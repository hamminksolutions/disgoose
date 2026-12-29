import type { ReleaseGroupResult } from "./client";
import { artistNameMatch, normalizeSearchText } from "./relevance";
import snapshot from "./popularitySnapshot.json";

const BASE_URL = "https://api.listenbrainz.org/1/";
const USER_AGENT = "Disgoose/0.1 (contact: https://disgoose.vercel.app)";
const MBID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const MAX_MATCHING_ARTISTS = 6;
const REVALIDATE_SECONDS = 86_400;

export type PopularArtist = { id: string; name: string; plays: number };
export type PopularAlbum = ReleaseGroupResult & { listeners: number; type: "Album" | "EP"; plays?: number };
export type ArtistWithAlbums = PopularArtist & { albums: PopularAlbum[] };
export type PopularAlbumHint = { id: string; title: string; artist: string; type: "Album" | "EP"; plays: number };

export function selectPopularArtists(query: string, artists: PopularArtist[]): PopularArtist[] {
  const matching = artists.map((artist) => ({ artist, match: artistNameMatch(query, artist.name) }))
    .filter(({ match }) => match > 0);
  const best = Math.max(0, ...matching.map(({ match }) => match));
  return matching.filter(({ match }) => !normalizeSearchText(query).includes(" ") || match === best)
    .sort((a, b) => b.match - a.match || b.artist.plays - a.artist.plays || a.artist.id.localeCompare(b.artist.id))
    .slice(0, MAX_MATCHING_ARTISTS).map(({ artist }) => artist);
}

export function interleavePopularAlbums(artists: ArtistWithAlbums[]): PopularAlbum[] {
  const results: PopularAlbum[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < Math.max(0, ...artists.map(({ albums }) => albums.length)); i++) {
    for (const { albums } of artists) {
      const album = albums[i];
      if (album && !seen.has(album.id)) {
        results.push(album);
        seen.add(album.id);
      }
    }
  }
  return results;
}

export function getPopularitySnapshot(query: string): ArtistWithAlbums[] {
  return selectPopularArtists(query, snapshot.artists).map((artist) => ({
    ...artist,
    albums: snapshot.albums.filter(({ artistId }) => artistId === artist.id).slice(0, 8)
      .map(({ id, title, artist, type, plays }) => ({ id, title, artist, type: type as PopularAlbum["type"], listeners: 0, plays })),
  }));
}

/** Exact canonical album matches from the local chart help broad title searches. */
export function getPopularAlbumHints(query: string): PopularAlbumHint[] {
  const term = normalizeSearchText(query);
  if (!term || term.length < 3) return [];
  const withoutArticle = (value: string) => value.replace(/^the /, "");
  return snapshot.albums
    .filter((album) => {
      const title = normalizeSearchText(album.title);
      const combined = normalizeSearchText(`${album.title} ${album.artist}`);
      const reverseCombined = normalizeSearchText(`${album.artist} ${album.title}`);
      return title === term || withoutArticle(title) === term || title === `the ${term}` ||
        combined === term || reverseCombined === term;
    })
    .sort((a, b) => b.plays - a.plays || a.id.localeCompare(b.id))
    .slice(0, 10)
    .map(({ id, title, artist, type, plays }) => ({
      id, title, artist, type: type as PopularAlbumHint["type"], plays,
    }));
}

export function createListenBrainzClient(fetchImpl: typeof fetch = (input, init) => fetch(input, init)) {
  async function get<T>(path: string, options: RequestInit & { next?: { revalidate: number } } = {}): Promise<T> {
    const response = await fetchImpl(BASE_URL + path, {
      ...options,
      headers: { "User-Agent": USER_AGENT, ...options.headers },
      signal: AbortSignal.timeout(options.next ? 10_000 : 2_000),
    });
    if (!response.ok) throw new Error(`ListenBrainz returned ${response.status}`);
    return response.json() as Promise<T>;
  }

  async function findArtists(query: string): Promise<PopularArtist[]> {
    const body = await get<{ payload?: { artists?: { artist_mbid: string; artist_name: string; listen_count: number }[] } }>(
      "stats/sitewide/artists?range=all_time&count=1000", { next: { revalidate: REVALIDATE_SECONDS } }
    );
    return selectPopularArtists(query, (body.payload?.artists ?? [])
      .filter(({ artist_mbid, artist_name }) => MBID.test(artist_mbid) && typeof artist_name === "string")
      .map(({ artist_mbid, artist_name, listen_count }) => ({ id: artist_mbid, name: artist_name, plays: listen_count })));
  }

  async function topAlbums(artist: PopularArtist): Promise<PopularAlbum[]> {
    const rows = await get<{
      release_group_mbid: string;
      total_user_count: number | null;
      artist?: { name?: string };
      release_group?: { name?: string; type?: string };
    }[]>(`popularity/top-release-groups-for-artist/${artist.id}`, { next: { revalidate: REVALIDATE_SECONDS } });
    const name = normalizeSearchText(artist.name);
    const results: PopularAlbum[] = [];
    for (const { release_group_mbid, total_user_count, artist: credit, release_group: group } of rows) {
      if (!MBID.test(release_group_mbid) || !credit?.name || normalizeSearchText(credit.name) !== name ||
        !group?.name || (group.type !== "Album" && group.type !== "EP")) continue;
      results.push({ id: release_group_mbid, title: group.name, artist: credit.name,
        type: group.type, listeners: total_user_count ?? 0 });
    }
    return results.sort((a, b) => Number(a.type === "EP") - Number(b.type === "EP") || b.listeners - a.listeners)
      .slice(0, 8);
  }

  async function listenerCounts(kind: "artist" | "release-group", ids: string[]): Promise<Map<string, number>> {
    const validIds = [...new Set(ids.filter((id) => MBID.test(id)))].slice(0, 100);
    if (!validIds.length) return new Map();
    const entity = kind.replace("-", "_");
    const rows = await get<Record<string, unknown>[]>(`popularity/${kind}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [`${entity}_mbids`]: validIds }),
    });
    return new Map(rows.flatMap((row) => {
      const id = row[`${entity}_mbid`];
      const count = row.total_user_count;
      return typeof id === "string" && typeof count === "number" && Number.isFinite(count) && count >= 0
        ? [[id, count] as const] : [];
    }));
  }

  async function discover(query: string, known: PopularArtist[] = []): Promise<ArtistWithAlbums[]> {
    const artists = known.length ? known : await findArtists(query).catch(() => []);
    return Promise.all(artists.map(async (artist) => ({ ...artist, albums: await topAlbums(artist).catch(() => []) })));
  }

  return { discover, listenerCounts };
}
