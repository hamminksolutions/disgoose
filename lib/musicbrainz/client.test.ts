import { describe, it, expect, vi } from "vitest";
import { createMusicBrainzClient } from "./client";

function releaseGroup({
  id,
  title,
  artist,
  artistId,
  score = 50,
  primaryType = "Album",
  secondaryTypes = [],
}: {
  id: string;
  title: string;
  artist: string;
  artistId?: string;
  score?: number;
  primaryType?: string;
  secondaryTypes?: string[];
}) {
  return {
    id,
    score,
    title,
    "primary-type": primaryType,
    "secondary-types": secondaryTypes,
    "artist-credit": [
      {
        name: artist,
        joinphrase: "",
        ...(artistId ? { artist: { id: artistId, name: artist } } : {}),
      },
    ],
  };
}

function mockMusicBrainz(releaseGroups: unknown[], status = 200) {
  const fetchImpl = vi.fn().mockImplementation(async () => ({
    ok: status >= 200 && status < 300,
    status,
    json: async () => ({ "release-groups": releaseGroups }),
  }));
  return fetchImpl;
}

describe("createMusicBrainzClient", () => {
  it("searches the full artist index for names missing from the popularity chart", async () => {
    const fetchImpl: typeof fetch = vi.fn(async () => Response.json({ artists: [
      { id: "will", name: "Will Smith", score: 90 },
      { id: "elliott", name: "Elliott Smith", score: 86 },
      { id: "smiths", name: "The Smiths", score: 83 },
      { id: "other", name: "Smithfield", score: 99 },
    ] }));
    const result = await createMusicBrainzClient(fetchImpl).searchArtists("smith", {
      listenerCounts: async () => new Map([["smiths", 200], ["smithfield", 1]]),
    });
    expect(result.map(({ name }) => name)).toEqual(["The Smiths", "Will Smith", "Elliott Smith", "Smithfield"]);
    const url = new URL(String(vi.mocked(fetchImpl).mock.calls[0][0]));
    expect(url.pathname).toBe("/ws/2/artist/");
    expect(url.searchParams.get("query")).toContain("artist:(smith OR smith*)");
  });

  it("pages website albums and EPs by canonical artist ID", async () => {
    const rows = [releaseGroup({ id: "one", title: "First", artist: "Example" }),
      releaseGroup({ id: "two", title: "Second", artist: "Example", primaryType: "EP" })];
    const fetchImpl: typeof fetch = vi.fn(async () => Response.json({ "release-group-count": 53, "release-groups": rows }));
    const page = await createMusicBrainzClient(fetchImpl).artistDiscography("12345678-1234-1234-1234-123456789012", 50);
    expect(page.results.map(({ id }) => id)).toEqual(["one", "two"]);
    expect(page.nextOffset).toBe(52);
    const url = new URL(String(vi.mocked(fetchImpl).mock.calls[0][0]));
    expect(url.searchParams.get("query")).toBeNull();
    expect(url.searchParams.get("artist")).toBe("12345678-1234-1234-1234-123456789012");
    expect(url.searchParams.get("type")).toBe("album|ep");
    expect(url.searchParams.get("release-group-status")).toBe("website-default");
    expect(url.searchParams.get("inc")).toBe("artist-credits");
    expect(url.searchParams.get("offset")).toBe("50");
  });
  it("uses one release-group query for title and artist fields", async () => {
    const fetchImpl = mockMusicBrainz([]);
    const client = createMusicBrainzClient(fetchImpl);

    await client.searchReleaseGroups("ok computer");

    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url] = fetchImpl.mock.calls[0];
    const parsed = new URL(String(url));
    expect(parsed.pathname).toBe("/ws/2/release-group/");
    expect(parsed.searchParams.get("fmt")).toBe("json");
    expect(parsed.searchParams.get("limit")).toBe("100");
    expect(parsed.searchParams.get("query")).toContain('releasegroup:"ok computer"');
    expect(parsed.searchParams.get("query")).toContain('artistname:"ok computer"');
    expect(parsed.searchParams.get("query")).toContain('creditname:"ok computer"');
    expect(parsed.searchParams.get("query")).toContain("AND");
  });

  it("can match query terms across artist and title fields", async () => {
    const fetchImpl = mockMusicBrainz([]);
    const client = createMusicBrainzClient(fetchImpl);

    await client.searchReleaseGroups("michael jackson thriller");

    const [url] = fetchImpl.mock.calls[0];
    const query = new URL(String(url)).searchParams.get("query") ?? "";
    expect(query).toContain("releasegroup:michael OR artistname:michael OR creditname:michael");
    expect(query).toContain("releasegroup:jackson OR artistname:jackson OR creditname:jackson");
    expect(query).toContain("releasegroup:thriller OR artistname:thriller OR creditname:thriller");
    expect(query.match(/\) AND \(releasegroup:/g)).toHaveLength(2);
  });

  it("ranks the credited artist's original album above a tribute with the same words", async () => {
    const fetchImpl = mockMusicBrainz([
      releaseGroup({ id: "tribute", title: "Thriller: A Metal Tribute to Michael Jackson", artist: "Various Artists", score: 100 }),
      releaseGroup({ id: "original", title: "Thriller", artist: "Michael Jackson", score: 88 }),
    ]);
    const client = createMusicBrainzClient(fetchImpl);

    expect((await client.searchReleaseGroups("michael jackson thriller"))[0]?.id).toBe("original");
    expect((await client.searchReleaseGroups("thriller michael jackson"))[0]?.id).toBe("original");
  });

  it("skips the grouped multi-field fallback when a query has more than eight unique terms", async () => {
    const fetchImpl = mockMusicBrainz([]);
    const client = createMusicBrainzClient(fetchImpl);

    await client.searchReleaseGroups("one two three four five six seven eight nine");

    const [url] = fetchImpl.mock.calls[0];
    const query = new URL(String(url)).searchParams.get("query") ?? "";
    expect(query).toContain('releasegroup:"one two three four five six seven eight nine"');
    expect(query).not.toContain(" OR ((releasegroup:");
  });

  it("ranks a partial artist match above a title-only substring match", async () => {
    const fetchImpl = mockMusicBrainz([
      releaseGroup({ id: "title", title: "A Stone's Throw", artist: "Various Artists", score: 100 }),
      releaseGroup({ id: "artist", title: "Sticky Fingers", artist: "The Rolling Stones", score: 80 }),
    ]);
    const results = await createMusicBrainzClient(fetchImpl).searchReleaseGroups("stone");
    expect(results[0]?.id).toBe("artist");
  });

  it("sends an identifying User-Agent on its single request", async () => {
    const fetchImpl = mockMusicBrainz([]);
    const client = createMusicBrainzClient(fetchImpl);

    await client.searchReleaseGroups("Radiohead");

    const [, options] = fetchImpl.mock.calls[0];
    const userAgent = (options as { headers: Record<string, string> }).headers["User-Agent"];
    expect(userAgent).toMatch(/^Disgoose\/[\d.]+ \(contact: .+\)$/);
  });

  it("ranks exact artist-credit matches ahead of title-only matches", async () => {
    const fetchImpl = mockMusicBrainz([
      releaseGroup({
        id: "unrelated-title",
        title: "Radiohead",
        artist: "Various Artists",
        score: 100,
        secondaryTypes: ["Compilation"],
      }),
      releaseGroup({
        id: "radiohead-album",
        title: "OK Computer",
        artist: "Radiohead",
        artistId: "radiohead-artist-id",
        score: 90,
      }),
    ]);
    const client = createMusicBrainzClient(fetchImpl);

    const results = await client.searchReleaseGroups("radiohead");

    expect(results.map((result) => result.id)).toEqual(["radiohead-album", "unrelated-title"]);
  });

  it("keeps exact title searches effective and prefers plain Albums to secondary editions", async () => {
    const fetchImpl = mockMusicBrainz([
      releaseGroup({
        id: "live-edition",
        title: "OK Computer",
        artist: "Radiohead",
        score: 100,
        secondaryTypes: ["Live"],
      }),
      releaseGroup({
        id: "exact-studio-album",
        title: "OK Computer",
        artist: "Radiohead",
        score: 90,
      }),
      releaseGroup({
        id: "near-title",
        title: "OK Computer: A Tribute",
        artist: "Other Artist",
        score: 100,
      }),
    ]);
    const client = createMusicBrainzClient(fetchImpl);

    const results = await client.searchReleaseGroups("ok computer");

    expect(results.map((result) => result.id)).toEqual([
      "exact-studio-album",
      "live-edition",
      "near-title",
    ]);
  });

  it("deduplicates by canonical release-group ID and retains the highest-scoring record", async () => {
    const fetchImpl = mockMusicBrainz([
      releaseGroup({ id: "canonical-mbid", title: "Something", artist: "Artist", score: 20 }),
      releaseGroup({ id: "canonical-mbid", title: "Something Better", artist: "Artist", score: 90 }),
    ]);
    const client = createMusicBrainzClient(fetchImpl);

    const results = await client.searchReleaseGroups("something");

    expect(results).toEqual([{ id: "canonical-mbid", title: "Something Better", artist: "Artist" }]);
  });

  it("uses popularity for comparable names and chooses a more specific name first", async () => {
    const fetchImpl = mockMusicBrainz([
      releaseGroup({ id: "obscure", title: "Older Album", artist: "Simone Quartz", artistId: "quartz", score: 100 }),
      releaseGroup({ id: "famous-other", title: "Deep Cut", artist: "Simone Orchard", artistId: "orchard" }),
      releaseGroup({ id: "famous-best", title: "Favorite Album", artist: "Simone Orchard", artistId: "orchard" }),
    ]);
    const listenerCounts = vi.fn(async (kind: string) => kind === "artist"
      ? new Map([["orchard", 1_000], ["quartz", 10]])
      : new Map([["famous-best", 200], ["famous-other", 100]]));
    const client = createMusicBrainzClient(fetchImpl);

    const results = await client.searchReleaseGroups("simone", [], { listenerCounts });
    expect(results.map(({ id }) => id)).toEqual(["famous-best", "obscure", "famous-other"]);
    const specific = await client.searchReleaseGroups("simone q", [], { listenerCounts });
    expect(specific[0]?.id).toBe("obscure");
    const [url] = fetchImpl.mock.calls[1];
    expect(new URL(String(url)).searchParams.get("query")).toContain("artistname:(simone AND q*)");
  });

  it("adds discovered artist and album ids to the official release-group query", async () => {
    const fetchImpl = mockMusicBrainz([]);
    const client = createMusicBrainzClient(fetchImpl);
    await client.searchReleaseGroups("example", [{
      id: "artist-id", name: "Example", plays: 500,
      albums: [{ id: "album-id", title: "Sample", artist: "Example", type: "Album", listeners: 55 }],
    }]);
    const [url] = fetchImpl.mock.calls[0];
    const query = new URL(String(url)).searchParams.get("query");
    expect(query).toContain("arid:artist-id");
    expect(query).toContain("rgid:album-id^20");
    expect(query).toMatch(/\) AND status:official AND \(primarytype:album OR primarytype:ep\)$/);
  });

  it("adds light artist diversity to broad searches", async () => {
    const fetchImpl = mockMusicBrainz([
      releaseGroup({ id: "artist-a-1", title: "Love One", artist: "Artist A", score: 100 }),
      releaseGroup({ id: "artist-a-2", title: "Love Two", artist: "Artist A", score: 99 }),
      releaseGroup({ id: "artist-a-3", title: "Love Three", artist: "Artist A", score: 98 }),
      releaseGroup({ id: "artist-b-1", title: "Love Four", artist: "Artist B", score: 80 }),
    ]);
    const client = createMusicBrainzClient(fetchImpl);

    const results = await client.searchReleaseGroups("love");

    expect(results.slice(0, 3).map((result) => result.id)).toEqual([
      "artist-a-1",
      "artist-a-2",
      "artist-b-1",
    ]);
  });

  it("excludes non-albums and singles", async () => {
    const fetchImpl = mockMusicBrainz([
      releaseGroup({ id: "single", title: "Creep", artist: "Radiohead", primaryType: "Single", score: 100 }),
      releaseGroup({ id: "ep", title: "My Iron Lung", artist: "Radiohead", primaryType: "EP", score: 80 }),
      releaseGroup({ id: "album", title: "Pablo Honey", artist: "Radiohead", primaryType: "Album", score: 70 }),
      releaseGroup({ id: "unknown", title: "Unknown", artist: "Radiohead", primaryType: "Other", score: 60 }),
    ]);
    const client = createMusicBrainzClient(fetchImpl);

    const results = await client.searchReleaseGroups("radiohead");

    expect(results.map((result) => result.id).sort()).toEqual(["album", "ep"]);
  });

  it("escapes Lucene syntax in user queries", async () => {
    const fetchImpl = mockMusicBrainz([]);
    const client = createMusicBrainzClient(fetchImpl);

    await client.searchReleaseGroups('a "quoted" query');

    const [url] = fetchImpl.mock.calls[0];
    const query = new URL(String(url)).searchParams.get("query") ?? "";
    expect(query).toContain('releasegroup:"a \\\"quoted\\\" query"');
    expect(query).toContain('artistname:"a \\\"quoted\\\" query"');
  });

  it("throws when the combined MusicBrainz search fails", async () => {
    const fetchImpl = mockMusicBrainz([], 503);
    const client = createMusicBrainzClient(fetchImpl);

    await expect(client.searchReleaseGroups("anything")).rejects.toThrow("status 503");
  });
});
