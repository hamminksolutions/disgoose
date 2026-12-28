import { get } from "node:https";
import { readFile, writeFile } from "node:fs/promises";

const root = "https://api.listenbrainz.org/1/";
const userAgent = "Disgoose/0.1 (contact: https://disgoose.vercel.app)";
const output = new URL("../lib/musicbrainz/popularitySnapshot.json", import.meta.url);
const idPattern = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function fetchJson(path) {
  return new Promise((resolve, reject) => {
    const request = get(root + path, { family: 4, timeout: 25_000, headers: { "User-Agent": userAgent } }, (response) => {
      let body = "";
      response.setEncoding("utf8");
      response.on("data", (part) => { body += part; });
      response.on("error", reject);
      response.on("end", () => {
        try {
          if (response.statusCode !== 200) throw new Error(`ListenBrainz returned ${response.statusCode}`);
          resolve(JSON.parse(body));
        } catch (error) { reject(error); }
      });
    });
    request.on("error", reject);
    request.on("timeout", () => request.destroy(new Error("ListenBrainz request timed out")));
  });
}

async function retry(path) {
  try { return await fetchJson(path); }
  catch { return fetchJson(path); }
}

const chartParams = "range=all_time&count=1000";
const [artistFile, albumFile] = process.argv.slice(2);
const [artistChart, albumChart] = await Promise.all(artistFile && albumFile
  ? [artistFile, albumFile].map(async (path) => JSON.parse(await readFile(path, "utf8")))
  : ["artists", "release-groups"].map((kind) => retry(`stats/sitewide/${kind}?${chartParams}`)));
const artists = artistChart.payload.artists.filter((row) => idPattern.test(row.artist_mbid))
  .map(({ artist_mbid, artist_name, listen_count }) => ({ id: artist_mbid, name: artist_name, plays: listen_count }));
const groups = albumChart.payload.release_groups.filter((row) => idPattern.test(row.release_group_mbid)
  && row.artist_mbids?.length === 1 && idPattern.test(row.artist_mbids[0]));

const size = 80;
const batches = Array.from({ length: Math.ceil(groups.length / size) }, (_, index) => groups.slice(index * size, (index + 1) * size));
async function loadAlbums(batch) {
  const ids = batch.map(({ release_group_mbid }) => release_group_mbid).join(",");
  const metadata = await retry(`metadata/release_group/?release_group_mbids=${ids}&inc=release`);
  return batch.flatMap((row) => {
    const group = metadata[row.release_group_mbid]?.release_group;
    if (group?.type !== "Album" && group?.type !== "EP") return [];
    return [{ id: row.release_group_mbid, title: group.name || row.release_group_name, artist: row.artist_name,
      artistId: row.artist_mbids[0], type: group.type, plays: row.listen_count }];
  });
}

let next = 0;
const completed = await Promise.all(Array.from({ length: 3 }, async () => {
  const results = [];
  while (next < batches.length) {
    const index = next++;
    results.push(...await loadAlbums(batches[index]));
  }
  return results;
}));
const albums = completed.flat().sort((a, b) => b.plays - a.plays || a.id.localeCompare(b.id));
if (artists.length < 500 || albums.length < 500) throw new Error("Incomplete popularity snapshot");
await writeFile(output, JSON.stringify({
  updatedAt: new Date(Math.min(artistChart.payload.last_updated, albumChart.payload.last_updated) * 1000).toISOString(),
  artists,
  albums,
}) + "\n");
console.log(`Saved ${artists.length} artists and ${albums.length} albums and EPs from ListenBrainz.`);
