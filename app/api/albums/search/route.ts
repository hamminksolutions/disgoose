import { after, NextRequest, NextResponse } from "next/server";
import { unstable_cache } from "next/cache";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createMusicBrainzClient } from "@/lib/musicbrainz/client";
import { createListenBrainzClient, getPopularAlbumHints, getPopularitySnapshot, interleavePopularAlbums, type ArtistWithAlbums } from "@/lib/musicbrainz/listenBrainz";
import { createCoverArtClient } from "@/lib/musicbrainz/coverArtClient";
import { createCoverArtMirror } from "@/lib/musicbrainz/coverArtMirror";
import { createRateLimitedMusicBrainzFetch } from "@/lib/musicbrainz/rateLimitedFetch";
import { cacheSearchCovers, getAlbumsByArtistNames, prepareSearchResults, searchCachedAlbums } from "@/lib/musicbrainz/searchAlbums";
import { artistNameMatch, normalizeSearchText } from "@/lib/musicbrainz/relevance";

const listenBrainz = createListenBrainzClient();

const searchCatalog = unstable_cache(
  async (query: string, artists: ArtistWithAlbums[], albumHints: ReturnType<typeof getPopularAlbumHints>) => {
    const supabase = createAdminSupabaseClient();
    const musicbrainz = createMusicBrainzClient(createRateLimitedMusicBrainzFetch(fetch, { supabase }));
    return musicbrainz.searchReleaseGroups(query, artists, listenBrainz, albumHints);
  },
  ["album-search-popularity-v2"],
  { revalidate: 60 * 60 }
);

const searchArtists = unstable_cache(async (query: string) => {
  const supabase = createAdminSupabaseClient();
  const musicbrainz = createMusicBrainzClient(createRateLimitedMusicBrainzFetch(fetch, { supabase }));
  return musicbrainz.searchArtists(query, listenBrainz);
}, ["artist-search-v1"], { revalidate: 60 * 60 * 24 });

const artistDiscography = unstable_cache(async (artistId: string, offset: number) => {
  const supabase = createAdminSupabaseClient();
  const musicbrainz = createMusicBrainzClient(createRateLimitedMusicBrainzFetch(fetch, { supabase }));
  return musicbrainz.artistDiscography(artistId, offset);
}, ["artist-discography-browse-v1"], { revalidate: 60 * 60 * 24 });

// Cover lookups and downloads happen after sending the results.
const fetchCover: typeof fetch = (input, init) =>
  fetch(input, { ...init, signal: AbortSignal.timeout(5_000) });

function classifySearchFailure(error: unknown): string {
  if (!(error instanceof Error)) return "unknown";
  const musicBrainzStatus = error.message.match(/^MusicBrainz request failed with status (\d+)$/);
  if (musicBrainzStatus) return `musicbrainz_http_${musicBrainzStatus[1]}`;
  if (error.message === "Could not reserve a MusicBrainz request slot") {
    return "musicbrainz_slot_reservation_failed";
  }
  if (error.message === "MusicBrainz request slot was invalid") {
    return "musicbrainz_slot_timestamp_invalid";
  }
  if (error.name === "TimeoutError") return "musicbrainz_timeout";
  return `unexpected_${error.name || "error"}`;
}

async function findSearchAlbums(query: string, supabase: ReturnType<typeof createAdminSupabaseClient>) {
  const artists = getPopularitySnapshot(query);
  const albumHints = getPopularAlbumHints(query);
  const lookup = searchCatalog(query, artists, albumHints).then(
    (results) => ({ results }),
    (error: unknown) => ({ error })
  );
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), artists.length ? 1_100 : 1_800);
  });
  const outcome = await Promise.race([lookup, deadline]);
  clearTimeout(timer);

  const finish = async (result: NonNullable<typeof outcome>) => {
    if ("error" in result) throw result.error;
    const snapshotPlays = new Map([
      ...artists.flatMap(({ albums }) => albums.map(({ id, plays }) => [id, plays ?? 0] as const)),
      ...albumHints.map(({ id, plays }) => [id, plays] as const),
    ]);
    const ranked = result.results.map((album, index) => ({ album, index }))
      .sort((a, b) => (snapshotPlays.get(b.album.id) ?? 0) - (snapshotPlays.get(a.album.id) ?? 0) || a.index - b.index)
      .map(({ album }) => album);
    return { albums: await prepareSearchResults(ranked, { supabase }), partial: null };
  };
  if (outcome && "results" in outcome && outcome.results.length) return finish(outcome);

  const cached = await getAlbumsByArtistNames(
    artists.filter(({ albums }) => !albums.length).map(({ name }) => name), { supabase }
  );
  const rankedArtists = artists.map((artist) => {
    if (artist.albums.length) return artist;
    const album = cached.find(({ artist: name }) => name === artist.name);
    if (!album) return artist;
    return { ...artist, albums: [{ id: album.mbReleaseGroupId, title: album.title,
      artist: album.artist, listeners: 0, type: "Album" as const }] };
  });
  const missing = rankedArtists.filter(({ albums }) => !albums.length);
  const popular = [...new Map([...albumHints.map((album) => ({
    ...album, listeners: 0,
  })), ...interleavePopularAlbums(rankedArtists)].map((album) => [album.id, album] as const)).values()]
    .slice(0, 25);
  if (missing.length && popular.length) {
    after(async () => {
      const recent = interleavePopularAlbums(await listenBrainz.discover(query, missing));
      await prepareSearchResults(recent, { supabase });
    });
  }

  const albums = popular.length ? await prepareSearchResults(popular, { supabase })
    : await searchCachedAlbums(query, { supabase });
  if (albums.length) {
    // Let MusicBrainz finish warming the query cache for the next search.
    if (!outcome) after(async () => { await lookup; });
    return { albums, partial: popular.length ? "popular" : "cached" };
  }
  if (missing.length) {
    const recent = interleavePopularAlbums(await listenBrainz.discover(query, missing)).slice(0, 25);
    if (recent.length) return { albums: await prepareSearchResults(recent, { supabase }), partial: "popular" };
  }
  if (!outcome) {
    after(async () => {
      const completed = await lookup;
      if ("results" in completed && completed.results.length) {
        await prepareSearchResults(completed.results, { supabase });
      }
    });
    return { albums: [], partial: "unavailable" };
  }
  return finish(outcome);
}

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q")?.trim();
  if (!query) {
    return NextResponse.json(
      { error: "missing_query", message: "Query parameter 'q' is required" },
      { status: 400 }
    );
  }
  if (query.length > 200) {
    return NextResponse.json(
      { error: "query_too_long", message: "Search query must be 200 characters or fewer" },
      { status: 400 }
    );
  }

  try {
    const start = performance.now();
    const supabase = createAdminSupabaseClient();
    const mode = request.nextUrl.searchParams.get("mode");
    if (mode === "artists") {
      const local = getPopularitySnapshot(query).map(({ id, name, plays }) => ({ id, name, score: 0, listeners: plays }));
      let found: typeof local = [];
      let partial = false;
      const lookup = searchArtists(query).then(
        (results) => ({ results }),
        () => ({ results: null })
      );
      let timer: ReturnType<typeof setTimeout> | undefined;
      const outcome = await Promise.race([
        lookup,
        new Promise<null>((resolve) => { timer = setTimeout(() => resolve(null), 1_200); }),
      ]);
      clearTimeout(timer);
      if (outcome?.results) found = outcome.results;
      else {
        partial = true;
        if (!outcome) after(async () => { await lookup; });
      }
      const ranked = [...new Map([...found, ...local].map((artist) => [artist.id, artist])).values()]
        .sort((a, b) => artistNameMatch(query, b.name) - artistNameMatch(query, a.name) ||
          b.listeners - a.listeners || b.score - a.score || a.name.localeCompare(b.name));
      const seenNames = new Set<string>();
      const combined = ranked.filter(({ name }) => {
        const key = normalizeSearchText(name);
        if (seenNames.has(key)) return false;
        seenNames.add(key);
        return true;
      }).slice(0, 15);
      return NextResponse.json({ artists: combined, partial });
    }
    if (mode === "discography") {
      const artistId = request.nextUrl.searchParams.get("artistId") ?? "";
      const rawOffset = request.nextUrl.searchParams.get("offset") ?? "0";
      if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(artistId) ||
        !/^(0|[1-9]\d{0,5})$/.test(rawOffset)) {
        return NextResponse.json({ error: "invalid_artist_or_offset" }, { status: 400 });
      }
      const page = await artistDiscography(artistId, Number(rawOffset));
      const albums = await prepareSearchResults(page.results, { supabase });
      if (albums.some(({ coverUrl }) => !coverUrl)) {
        after(() => cacheSearchCovers(albums, { coverArt: createCoverArtClient(fetchCover),
          coverMirror: createCoverArtMirror(fetchCover), supabase }));
      }
      return NextResponse.json({ albums, nextOffset: page.nextOffset, total: page.total });
    }
    const { albums, partial } = await findSearchAlbums(query.normalize("NFC").replace(/\s+/gu, " ").toLowerCase(), supabase);
    if (albums.some(({ coverUrl }) => !coverUrl)) {
      after(() => cacheSearchCovers(albums, {
        coverArt: createCoverArtClient(fetchCover),
        coverMirror: createCoverArtMirror(fetchCover),
        supabase,
      }));
    }
    return NextResponse.json({ albums, partial,
      artists: getPopularitySnapshot(query).map(({ id, name }) => ({ id, name })) }, {
      headers: { "Server-Timing": `search;dur=${(performance.now() - start).toFixed(1)}` },
    });
  } catch (error) {
    console.error("Album search failed", { reason: classifySearchFailure(error) });
    return NextResponse.json(
      { error: "search_failed", message: "Could not search MusicBrainz right now" },
      { status: 502 }
    );
  }
}
