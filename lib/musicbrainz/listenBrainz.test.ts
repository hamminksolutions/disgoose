import { describe, expect, it, vi } from "vitest";
import { createListenBrainzClient, getPopularitySnapshot, interleavePopularAlbums, selectPopularArtists } from "./listenBrainz";

const artistIds = ["e20747e7-55a4-452e-8766-7b985585082d", "e520459c-dff4-491d-a6e4-c97be35e0044"];
const albumIds = ["3f974fbd-9db8-3dff-9466-b9ae6fd9146c", "0da340a0-6ad7-4fc2-a272-6f94393a7831"];

describe("ListenBrainz discovery", () => {
  it("uses real counts for broad queries and gives specific prefixes priority", () => {
    const artists = [
      { id: "one", name: "Joan Violet", plays: 5 },
      { id: "two", name: "Joan Meadow", plays: 15 },
      { id: "three", name: "A Band Named Joan", plays: 1 },
    ];
    expect(selectPopularArtists("joan", artists).map(({ id }) => id)).toEqual(["two", "one", "three"]);
    expect(selectPopularArtists("joan v", artists).map(({ id }) => id)).toEqual(["one"]);
    expect(selectPopularArtists("violet", artists).map(({ id }) => id)).toEqual(["one"]);
  });

  it("keeps common plural artist names alongside exact surname matches", () => {
    const artists = [
      { id: "one", name: "Elliott Smith", plays: 10 },
      { id: "two", name: "The Smiths", plays: 20 },
      { id: "three", name: "Smithfield", plays: 100 },
    ];
    expect(selectPopularArtists("smith", artists).map(({ id }) => id)).toEqual(["two", "one", "three"]);
  });

  it("uses the broad API snapshot for artist and album discovery outside the original examples", () => {
    expect(getPopularitySnapshot("Bowie")[0]?.name).toBe("David Bowie");
    expect(interleavePopularAlbums(getPopularitySnapshot("Bowie"))[0]?.artist).toBe("David Bowie");
    expect(getPopularitySnapshot("Frank O").map(({ name }) => name)).toEqual(["Frank Ocean"]);
  });

  it("uses canonical artist credits and skips unrelated collaborations and non-albums", async () => {
    const chart = { payload: { artists: [
      { artist_mbid: artistIds[0], artist_name: "Frank Zappa", listen_count: 7 },
      { artist_mbid: artistIds[1], artist_name: "Frank Ocean", listen_count: 150 },
    ] } };
    const one = (id: string, name: string, credit: string, type = "Album") => ({
      release_group_mbid: id, total_user_count: 20, artist: { name: credit }, release_group: { name, type },
    });
    const fetchImpl: typeof fetch = vi.fn(async (url) => Response.json(String(url).includes("sitewide") ? chart :
      String(url).endsWith(artistIds[0]) ? [one(albumIds[0], "Hot Rats", "Frank Zappa")] : [
        one(albumIds[1], "Unofficial collaboration", "Frank Ocean & Tame Impala"),
        one(albumIds[1], "Single", "Frank Ocean", "Single"),
        one(albumIds[1], "Blonde", "Frank Ocean"),
      ]));
    const result = await createListenBrainzClient(fetchImpl).discover("frank");
    expect(interleavePopularAlbums(result).map(({ title }) => title)).toEqual(["Blonde", "Hot Rats"]);
  });
});
