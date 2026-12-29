import type { ArtistWithAlbums, PopularAlbumHint, createListenBrainzClient } from "./listenBrainz";
import { artistNameMatch, normalizeSearchText as normalize } from "./relevance";

const USER_AGENT = "Disgoose/0.1 (contact: https://disgoose.vercel.app)";
const CANDIDATE_LIMIT = 100;
const RESULT_LIMIT = 25;

type RawReleaseGroup = {
  id: string;
  score?: number;
  title: string;
  "primary-type": string;
  "secondary-types"?: string[];
  "first-release-date"?: string;
  "artist-credit": {
    name: string;
    joinphrase?: string;
    artist?: { id: string; name?: string };
  }[];
};

export type ReleaseGroupResult = {
  id: string;
  title: string;
  artist: string;
};

export type ArtistResult = { id: string; name: string; score: number; listeners: number };
export type DiscographyPage = { results: ReleaseGroupResult[]; nextOffset: number | null; total: number };

const RATABLE_PRIMARY_TYPES = new Set(["Album", "EP"]);

function joinArtistCredits(credits: RawReleaseGroup["artist-credit"]): string {
  return credits.map((credit) => credit.name + (credit.joinphrase ?? "")).join("");
}

function toReleaseGroupResult(releaseGroup: RawReleaseGroup): ReleaseGroupResult {
  return {
    id: releaseGroup.id,
    title: releaseGroup.title,
    artist: joinArtistCredits(releaseGroup["artist-credit"]),
  };
}

function isRatable(releaseGroup: RawReleaseGroup): boolean {
  return RATABLE_PRIMARY_TYPES.has(releaseGroup["primary-type"]);
}

function editionRank(releaseGroup: RawReleaseGroup): number {
  const secondaryTypes = releaseGroup["secondary-types"] ?? [];
  return releaseGroup["primary-type"] === "Album" && secondaryTypes.length === 0 ? 0 : 1;
}

function queryTokens(query: string): string[] {
  return normalize(query).split(" ").filter(Boolean);
}

/** Higher values indicate closer text matches; exact artist credits count most. */
function textMatchRank(query: string, value: string): number {
  const normalizedQuery = normalize(query);
  const normalizedValue = normalize(value);
  if (!normalizedQuery || !normalizedValue) return 0;
  if (normalizedValue === normalizedQuery) return 4;
  if (normalizedValue.includes(normalizedQuery)) return 3;

  const tokens = queryTokens(query);
  const valueTokens = new Set(queryTokens(value));
  const matched = tokens.filter((token) => valueTokens.has(token)).length;
  if (matched === tokens.length) return 2;
  if (matched > 0) return 1;
  return 0;
}

function artistIds(releaseGroup: RawReleaseGroup): string[] {
  return releaseGroup["artist-credit"].flatMap((credit) =>
    credit.artist?.id ? [credit.artist.id] : []
  );
}

function artistMatchRank(query: string, releaseGroup: RawReleaseGroup): number {
  return Math.max(
    0,
    ...releaseGroup["artist-credit"].map((credit) => textMatchRank(query, credit.name)),
    textMatchRank(query, joinArtistCredits(releaseGroup["artist-credit"]))
  );
}

function titleMatchRank(query: string, releaseGroup: RawReleaseGroup): number {
  return textMatchRank(query, releaseGroup.title);
}

function combinedMatchRank(query: string, releaseGroup: RawReleaseGroup): number {
  return textMatchRank(query, `${releaseGroup.title} ${joinArtistCredits(releaseGroup["artist-credit"])}`);
}

function matchesArtistAndTitle(query: string, releaseGroup: RawReleaseGroup): boolean {
  const title = normalize(releaseGroup.title);
  return releaseGroup["artist-credit"].some(({ name }) => {
    const artist = normalize(name);
    return query === `${artist} ${title}` || query === `${title} ${artist}`;
  });
}

function hasExactArtistMatch(query: string, releaseGroup: RawReleaseGroup): boolean {
  const normalizedQuery = normalize(query);
  return releaseGroup["artist-credit"].some((credit) => normalize(credit.name) === normalizedQuery);
}

function dedupeReleaseGroups(raw: RawReleaseGroup[]): RawReleaseGroup[] {
  const byId = new Map<string, RawReleaseGroup>();
  for (const releaseGroup of raw) {
    const current = byId.get(releaseGroup.id);
    if (!current || (releaseGroup.score ?? 0) > (current.score ?? 0)) {
      byId.set(releaseGroup.id, releaseGroup);
    }
  }
  return [...byId.values()];
}

function spreadBroadResults(raw: RawReleaseGroup[], perArtistLimit: number): RawReleaseGroup[] {
  const firstTen: RawReleaseGroup[] = [];
  const remaining: RawReleaseGroup[] = [];
  const perArtist = new Map<string, number>();

  for (const releaseGroup of raw) {
    const primaryCredit = releaseGroup["artist-credit"][0];
    const artistKey = primaryCredit?.artist?.id ?? normalize(primaryCredit?.name ?? "unknown");
    const count = perArtist.get(artistKey) ?? 0;
    if (firstTen.length < 10 && count >= perArtistLimit) {
      remaining.push(releaseGroup);
      continue;
    }
    if (firstTen.length < 10) {
      firstTen.push(releaseGroup);
      perArtist.set(artistKey, count + 1);
    } else {
      remaining.push(releaseGroup);
    }
  }

  return [...firstTen, ...remaining];
}

function rankSearchResults(raw: RawReleaseGroup[], query: string, popularity?: {
  artists: ReadonlyMap<string, number>;
  albums: ReadonlyMap<string, number>;
  albumPlays: ReadonlyMap<string, number>;
  chart: ReadonlyMap<string, number>;
  chartAlbums: ReadonlyMap<string, number>;
}): ReleaseGroupResult[] {
  const normalizedQuery = normalize(query);
  const artistSpecificity = (group: RawReleaseGroup) => Math.max(0,
    ...group["artist-credit"].map(({ name }) => artistNameMatch(query, name)));
  const artistPopularity = (group: RawReleaseGroup, counts?: ReadonlyMap<string, number>) => Math.max(0,
    ...group["artist-credit"].filter(({ name }) => artistNameMatch(query, name) > 0)
      .map(({ artist }) => artist ? counts?.get(artist.id) ?? 0 : 0));

  const ranked = dedupeReleaseGroups(raw)
    .filter(isRatable)
    .sort((a, b) => {
      const aSpecificity = artistSpecificity(a);
      const bSpecificity = artistSpecificity(b);

      // Canonical albums known to match this title or artist query should be
      // considered before generic exact-name collisions from the catalog.
      const chartAlbumDiff = (popularity?.chartAlbums.get(b.id) ?? 0) -
        (popularity?.chartAlbums.get(a.id) ?? 0);
      if (chartAlbumDiff !== 0) return chartAlbumDiff;

      if (normalizedQuery.includes(" ") || !aSpecificity || !bSpecificity) {
        const exactArtistDiff = Number(hasExactArtistMatch(query, b)) - Number(hasExactArtistMatch(query, a));
        if (exactArtistDiff !== 0) return exactArtistDiff;
      }

      const exactCombinedDiff = Number(matchesArtistAndTitle(normalizedQuery, b)) -
        Number(matchesArtistAndTitle(normalizedQuery, a));
      if (exactCombinedDiff !== 0) return exactCombinedDiff;

      const exactTitleDiff = Number(titleMatchRank(query, b) === 4) - Number(titleMatchRank(query, a) === 4);
      if (!popularity?.chart.size && !aSpecificity && !bSpecificity && exactTitleDiff !== 0) return exactTitleDiff;
      if (aSpecificity !== bSpecificity) return bSpecificity - aSpecificity;
      if (aSpecificity > 0) {
        const listenersDiff = artistPopularity(b, popularity?.artists) - artistPopularity(a, popularity?.artists);
        if (listenersDiff !== 0) return listenersDiff;
        const chartDiff = artistPopularity(b, popularity?.chart) - artistPopularity(a, popularity?.chart);
        if (chartDiff !== 0) return chartDiff;
      }

      if (exactTitleDiff !== 0) return exactTitleDiff;

      const combinedDiff = combinedMatchRank(query, b) - combinedMatchRank(query, a);
      if (combinedDiff !== 0) return combinedDiff;

      const titleDiff = titleMatchRank(query, b) - titleMatchRank(query, a);
      if (titleDiff !== 0) return titleDiff;

      const artistDiff = artistMatchRank(query, b) - artistMatchRank(query, a);
      if (artistDiff !== 0) return artistDiff;

      const editionDiff = editionRank(a) - editionRank(b);
      if (editionDiff !== 0) return editionDiff;

      const albumListenersDiff = (popularity?.albums.get(b.id) ?? 0) - (popularity?.albums.get(a.id) ?? 0);
      if (albumListenersDiff !== 0) return albumListenersDiff;
      const albumPlaysDiff = (popularity?.albumPlays.get(b.id) ?? 0) - (popularity?.albumPlays.get(a.id) ?? 0);
      if (albumPlaysDiff !== 0) return albumPlaysDiff;

      if (exactTitleDiff !== 0) return exactTitleDiff;

      const scoreDiff = (b.score ?? 0) - (a.score ?? 0);
      return scoreDiff;
    });

  const best = ranked[0];
  if (!best) return [];
  const exact = hasExactArtistMatch(query, best) || matchesArtistAndTitle(normalizedQuery, best) ||
    titleMatchRank(query, best) === 4;
  const bestArtistMatch = artistSpecificity(best);
  const comparable = ranked.filter((group) => artistSpecificity(group) === bestArtistMatch);
  // Keep the strongest matches ahead of weaker ones while giving each
  // matching artist room in the first few rows of an ambiguous search.
  const ordered = exact ? ranked : bestArtistMatch > 0
    ? [...spreadBroadResults(comparable, 1), ...ranked.filter((group) => artistSpecificity(group) !== bestArtistMatch)]
    : spreadBroadResults(ranked, 2);
  return ordered.slice(0, RESULT_LIMIT).map(toReleaseGroupResult);
}

export function rankCachedSearchResults(results: ReleaseGroupResult[], query: string): ReleaseGroupResult[] {
  return rankSearchResults(results.map(({ id, title, artist }) => ({
    id,
    title,
    "primary-type": "Album",
    "artist-credit": [{ name: artist }],
  })), query);
}

function escapeLucenePhrase(query: string): string {
  return query.replace(/[+\-&|!(){}\[\]^"~*?:\\/]/g, "\\$&");
}

function buildReleaseGroupQuery(query: string, artists: ArtistWithAlbums[], albumHints: PopularAlbumHint[]): string {
  const phrase = `"${escapeLucenePhrase(query.trim())}"`;
  const fields = ["releasegroup", "artistname", "creditname"];
  const clauses = [`(${fields.map((field) => `${field}:${phrase}`).join(" OR ")})`];

  const tokens = [...new Set(queryTokens(query))];
  if (tokens.length > 1 && tokens.length <= 8) {
    // Let words match across artist and title, e.g. Michael Jackson + Thriller.
    const tokenClauses = tokens.map((token) => {
      const escapedToken = escapeLucenePhrase(token);
      return `(${fields.map((field) => `${field}:${escapedToken}`).join(" OR ")})`;
    });
    clauses.push(`(${tokenClauses.join(" AND ")})`);
  }

  if (tokens.length > 1 && tokens.length <= 5 && tokens[0].length >= 3) {
    const artistPrefix = tokens.map((token, i) => `${escapeLucenePhrase(token)}${i === tokens.length - 1 ? "*" : ""}`).join(" AND ");
    clauses.push(`artistname:(${artistPrefix})`, `creditname:(${artistPrefix})`);
  }

  for (const { id, albums } of artists) {
    clauses.push(`arid:${id}`);
    for (const album of albums.slice(0, 4)) clauses.push(`rgid:${album.id}^20`);
  }
  for (const album of albumHints) clauses.push(`rgid:${album.id}^20`);
  return `(${clauses.join(" OR ")}) AND status:official AND (primarytype:album OR primarytype:ep)`;
}

export function createMusicBrainzClient(fetchImpl: typeof fetch) {
  async function fetchJson<T>(url: string): Promise<T> {
    const response = await fetchImpl(url, {
      headers: { "User-Agent": USER_AGENT },
    });

    if (!response.ok) {
      throw new Error(`MusicBrainz request failed with status ${response.status}`);
    }

    return response.json() as Promise<T>;
  }

  async function searchReleaseGroups(query: string, artists: ArtistWithAlbums[], albumHints: PopularAlbumHint[]): Promise<RawReleaseGroup[]> {
    const params = new URLSearchParams({
      query: buildReleaseGroupQuery(query, artists, albumHints),
      fmt: "json",
      limit: String(CANDIDATE_LIMIT),
    });
    const body = await fetchJson<{ "release-groups": RawReleaseGroup[] }>(
      `https://musicbrainz.org/ws/2/release-group/?${params.toString()}`
    );
    return body["release-groups"];
  }

  return {
    async searchArtists(query: string, listenBrainz?: Pick<ReturnType<typeof createListenBrainzClient>, "listenerCounts">): Promise<ArtistResult[]> {
      const tokens = queryTokens(query).slice(0, 8).map(escapeLucenePhrase);
      const expression = tokens.length === 1 ? `artist:(${tokens[0]} OR ${tokens[0]}*)`
        : `artist:(${tokens.slice(0, -1).join(" AND ")} AND ${tokens.at(-1)}*)`;
      const params = new URLSearchParams({ query: expression, fmt: "json", limit: "100" });
      const body = await fetchJson<{ artists: { id: string; name: string; score?: number; type?: string }[] }>(
        `https://musicbrainz.org/ws/2/artist/?${params}`
      );
      const matches = body.artists.filter(({ name }) => artistNameMatch(query, name) > 0);
      const counts = await listenBrainz?.listenerCounts("artist", matches.map(({ id }) => id)).catch(() => new Map<string, number>());
      return matches.map(({ id, name, score }) => ({ id, name, score: score ?? 0, listeners: counts?.get(id) ?? 0 }))
        .sort((a, b) => artistNameMatch(query, b.name) - artistNameMatch(query, a.name) ||
          b.listeners - a.listeners || b.score - a.score || a.name.localeCompare(b.name)).slice(0, 15);
    },
    async artistDiscography(artistId: string, offset = 0): Promise<DiscographyPage> {
      const params = new URLSearchParams({
        artist: artistId, type: "album|ep", "release-group-status": "website-default",
        inc: "artist-credits", fmt: "json", limit: "50", offset: String(offset),
      });
      const body = await fetchJson<{ "release-group-count": number; "release-groups": RawReleaseGroup[] }>(
        `https://musicbrainz.org/ws/2/release-group/?${params}`
      );
      const raw = body["release-groups"];
      const count = body["release-group-count"];
      const sorted = dedupeReleaseGroups(raw.filter(isRatable)).sort((a, b) =>
        editionRank(a) - editionRank(b) ||
        (a["first-release-date"] ?? "9999").localeCompare(b["first-release-date"] ?? "9999") ||
        a.title.localeCompare(b.title));
      return { results: sorted.map(toReleaseGroupResult),
        nextOffset: offset + raw.length < count && raw.length > 0 ? offset + raw.length : null,
        total: count };
    },
    async searchReleaseGroups(query: string, artists: ArtistWithAlbums[] = [],
      listenBrainz?: Pick<ReturnType<typeof createListenBrainzClient>, "listenerCounts">,
      albumHints: PopularAlbumHint[] = []): Promise<ReleaseGroupResult[]> {
      const raw = await searchReleaseGroups(query, artists, albumHints);
      const [artistListeners, albumListeners] = await Promise.all([
        listenBrainz?.listenerCounts("artist", [...artists.map(({ id }) => id), ...raw.flatMap(artistIds)]).catch(() => new Map<string, number>()),
        listenBrainz?.listenerCounts("release-group", raw.map(({ id }) => id)).catch(() => new Map<string, number>()),
      ]);
      const albumCounts = new Map(artists.flatMap(({ albums }) => albums.map(({ id, listeners }) => [id, listeners] as const)));
      for (const [id, listeners] of albumListeners ?? []) albumCounts.set(id, listeners);
      return rankSearchResults(raw, query, {
        artists: artistListeners ?? new Map(),
        albums: albumCounts,
        albumPlays: new Map(artists.flatMap(({ albums }) => albums.map(({ id, plays }) => [id, plays ?? 0] as const))),
        chart: new Map(artists.map(({ id, plays }) => [id, plays])),
        chartAlbums: new Map([
          ...artists.flatMap(({ albums }) => albums.map(({ id, plays }) => [id, plays ?? 0] as const)),
          ...albumHints.map(({ id, plays }) => [id, plays] as const),
        ]),
      });
    },
  };
}
