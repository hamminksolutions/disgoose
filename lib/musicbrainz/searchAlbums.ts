import type { SupabaseClient } from "@supabase/supabase-js";
import type { CoverArtMirror } from "./coverArtMirror";
import { rankCachedSearchResults } from "./client";

export type Album = {
  mbReleaseGroupId: string;
  title: string;
  artist: string;
  coverUrl: string | null;
};

type MusicBrainzClient = {
  searchReleaseGroups: (
    query: string
  ) => Promise<{ id: string; title: string; artist: string }[]>;
};

type CoverArtClient = {
  getCoverUrl: (mbReleaseGroupId: string) => Promise<string | null>;
};

type AlbumsRow = {
  mb_release_group_id: string;
  title: string;
  artist: string;
  cover_url: string | null;
};

export type SearchReleaseGroup = { id: string; title: string; artist: string };

function rowToAlbum(row: AlbumsRow): Album {
  return {
    mbReleaseGroupId: row.mb_release_group_id,
    title: row.title,
    artist: row.artist,
    coverUrl: row.cover_url,
  };
}

export async function getCachedAlbum(
  mbReleaseGroupId: string,
  { supabase }: { supabase: SupabaseClient }
): Promise<Album | null> {
  const { data } = await supabase
    .from("albums")
    .select("mb_release_group_id, title, artist, cover_url")
    .eq("mb_release_group_id", mbReleaseGroupId)
    .maybeSingle();

  return data ? rowToAlbum(data as AlbumsRow) : null;
}

async function getCachedAlbums(
  releaseGroupIds: string[],
  { supabase }: { supabase: SupabaseClient }
): Promise<Map<string, Album>> {
  if (releaseGroupIds.length === 0) return new Map();

  const { data, error } = await supabase
    .from("albums")
    .select("mb_release_group_id, title, artist, cover_url")
    .in("mb_release_group_id", releaseGroupIds);
  if (error) throw new Error("Could not read album cache");

  return new Map(
    ((data ?? []) as AlbumsRow[]).map((row) => [row.mb_release_group_id, rowToAlbum(row)])
  );
}

export async function prepareSearchResults(
  results: SearchReleaseGroup[],
  { supabase }: { supabase: SupabaseClient }
): Promise<Album[]> {
  const cached = await getCachedAlbums(results.map(({ id }) => id), { supabase });
  const missing = results.filter(({ id }) => !cached.has(id));
  if (missing.length) {
    const { error } = await supabase.from("albums").upsert(
      missing.map(({ id, title, artist }) => ({ mb_release_group_id: id, title, artist })),
      { onConflict: "mb_release_group_id", ignoreDuplicates: true }
    );
    if (error) throw new Error("Could not cache search albums");
  }

  return results.map(({ id, title, artist }) => ({
    mbReleaseGroupId: id,
    title,
    artist,
    coverUrl: cached.get(id)?.coverUrl ?? null,
  }));
}

export async function getAlbumsByArtistNames(
  names: string[],
  { supabase }: { supabase: SupabaseClient }
): Promise<Album[]> {
  if (!names.length) return [];
  const { data } = await supabase.from("albums")
    .select("mb_release_group_id, title, artist, cover_url")
    .in("artist", names)
    .order("cached_at", { ascending: false })
    .limit(100);
  return ((data ?? []) as AlbumsRow[]).map(rowToAlbum);
}

export async function searchCachedAlbums(
  query: string,
  { supabase }: { supabase: SupabaseClient }
): Promise<Album[]> {
  // Only letters and numbers enter the PostgREST expressions. Each word can
  // appear in either field, so title and artist can be searched together.
  const terms = [...new Set(query.match(/[\p{L}\p{M}\p{N}]+/gu) ?? [])];
  if (!terms.length || terms.length > 8) return [];

  const matches = supabase.from("albums")
    .select("mb_release_group_id, title, artist, cover_url")
    .order("cached_at", { ascending: false })
    .limit(75);
  for (const term of terms) matches.or(`title.ilike.%${term}%,artist.ilike.%${term}%`);

  const { data, error } = await matches;
  if (error || !data?.length) return [];

  const rows = new Map((data as AlbumsRow[]).map((row) => [row.mb_release_group_id, row]));
  return rankCachedSearchResults((data as AlbumsRow[]).map((row) => ({
    id: row.mb_release_group_id,
    title: row.title,
    artist: row.artist,
  })), query).map(({ id }) => rowToAlbum(rows.get(id)!));
}

// Finds cover art for a release-group not yet in our cache and, if a mirror
// is configured, replaces the Cover Art Archive URL with our own mirrored
// copy so cover_url never points at a third party once mirroring is wired up.
async function fetchCoverUrl(
  mbReleaseGroupId: string,
  {
    coverArt,
    coverMirror,
    supabase,
  }: { coverArt?: CoverArtClient; coverMirror?: CoverArtMirror; supabase: SupabaseClient }
): Promise<string | null> {
  const coverArtUrl = coverArt ? await coverArt.getCoverUrl(mbReleaseGroupId) : null;
  if (!coverArtUrl || !coverMirror) return coverArtUrl;
  return coverMirror.mirror(coverArtUrl, mbReleaseGroupId, { supabase });
}

async function resolveAlbum(
  result: SearchReleaseGroup,
  {
    coverArt,
    coverMirror,
    supabase,
  }: { coverArt?: CoverArtClient; coverMirror?: CoverArtMirror; supabase?: SupabaseClient }
): Promise<Album> {
  let coverUrl: string | null = null;

  if (supabase) {
    const cached = await getCachedAlbum(result.id, { supabase });
    if (cached?.coverUrl) {
      coverUrl = cached.coverUrl;
    } else {
      coverUrl = await fetchCoverUrl(result.id, { coverArt, coverMirror, supabase });
      if (cached) {
        if (coverUrl) {
          await supabase
            .from("albums")
            .update({ cover_url: coverUrl })
            .eq("mb_release_group_id", result.id)
            .is("cover_url", null);
        }
      } else {
        // ignoreDuplicates -> INSERT ... ON CONFLICT DO NOTHING, so a
        // concurrent insert of the same new release-group never throws.
        await supabase.from("albums").upsert(
          {
            mb_release_group_id: result.id,
            title: result.title,
            artist: result.artist,
            cover_url: coverUrl,
          },
          { onConflict: "mb_release_group_id", ignoreDuplicates: true }
        );
      }
      // Re-read so a request that lost the race reports the row that
      // actually won, not the cover it independently fetched.
      const settled = await getCachedAlbum(result.id, { supabase });
      coverUrl = settled?.coverUrl ?? coverUrl;
    }
  }

  return {
    mbReleaseGroupId: result.id,
    title: result.title,
    artist: result.artist,
    coverUrl,
  };
}

/**
 * Mirror missing covers after the search response has been sent.
 * Keep this work bounded so a broad artist search cannot queue unbounded
 * third-party cover requests or Storage writes on one serverless invocation.
 */
export async function cacheSearchCovers(
  albums: Album[],
  {
    coverArt,
    coverMirror,
    supabase,
  }: { coverArt?: CoverArtClient; coverMirror?: CoverArtMirror; supabase: SupabaseClient }
): Promise<void> {
  const uncached = albums.filter(({ coverUrl }) => !coverUrl).slice(0, 25);

  let nextIndex = 0;
  const workerCount = Math.min(5, uncached.length);
  await Promise.all(
    Array.from({ length: workerCount }, async () => {
      while (nextIndex < uncached.length) {
        const { mbReleaseGroupId } = uncached[nextIndex++];
        try {
          const coverUrl = await fetchCoverUrl(mbReleaseGroupId, { coverArt, coverMirror, supabase });
          if (coverUrl) {
            await supabase.from("albums").update({ cover_url: coverUrl })
              .eq("mb_release_group_id", mbReleaseGroupId).is("cover_url", null);
          }
        } catch {
          // A cache/mirror failure must not turn an already-sent search into
          // a failed response. A later search can retry the missing album.
        }
      }
    })
  );
}

export async function searchAlbums(
  query: string,
  {
    musicbrainz,
    coverArt,
    coverMirror,
    supabase,
  }: {
    musicbrainz: MusicBrainzClient;
    coverArt?: CoverArtClient;
    coverMirror?: CoverArtMirror;
    supabase?: SupabaseClient;
  }
): Promise<Album[]> {
  const results = await musicbrainz.searchReleaseGroups(query);

  // Resolved in parallel: each result may need its own Cover Art Archive
  // round-trip, and doing those one at a time made a 25-result search take
  // 10-20+ seconds.
  return Promise.all(
    results.map((result) => resolveAlbum(result, { coverArt, coverMirror, supabase }))
  );
}
