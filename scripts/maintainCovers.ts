import { config as loadEnv } from "dotenv";
import sharp from "sharp";
import { createAdminSupabaseClient } from "../lib/supabase/admin";

loadEnv({ path: ".env.local" });

const BUCKET = "covers";
const PAGE_SIZE = 1_000;
const apply = process.argv.includes("--apply");

async function fetchAll<T>(
  readPage: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>
): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await readPage(from, from + PAGE_SIZE - 1);
    if (error) throw new Error(error.message);
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE_SIZE) return rows;
  }
}

async function main() {
  const supabase = createAdminSupabaseClient();
  const [ratings, wantToListen, albums] = await Promise.all([
    fetchAll<{ album_id: string }>((from, to) =>
      supabase.from("ratings").select("album_id").range(from, to)),
    fetchAll<{ album_id: string }>((from, to) =>
      supabase.from("want_to_listen").select("album_id").range(from, to)),
    fetchAll<{ id: string; mb_release_group_id: string; cover_url: string | null }>((from, to) =>
      supabase.from("albums").select("id, mb_release_group_id, cover_url").range(from, to)),
  ]);
  const activeAlbumIds = new Set([
    ...ratings.map(({ album_id }) => album_id),
    ...wantToListen.map(({ album_id }) => album_id),
  ]);
  const activeKeys = new Set(
    albums.filter(({ id }) => activeAlbumIds.has(id)).map(({ mb_release_group_id }) => mb_release_group_id)
  );

  const files = await fetchAll<{ name: string; metadata: { size?: number } | null }>(
    (from, to) => supabase.storage.from(BUCKET).list("", { limit: to - from + 1, offset: from })
  );
  const remove = files.filter(({ name }) => !activeKeys.has(name));
  const keep = files.filter(({ name }) => activeKeys.has(name));
  const removeBytes = remove.reduce((total, file) => total + (file.metadata?.size ?? 0), 0);
  const activeBytes = keep.reduce((total, file) => total + (file.metadata?.size ?? 0), 0);

  console.log(JSON.stringify({
    mode: apply ? "apply" : "preview",
    activeAlbums: activeAlbumIds.size,
    coversToKeep: keep.length,
    coversToRemove: remove.length,
    currentKeptMiB: Math.round(activeBytes / 1024 / 1024),
    reclaimableMiB: Math.round(removeBytes / 1024 / 1024),
  }, null, 2));

  if (!apply) return;
  if (process.env.COVER_MAINTENANCE_CONFIRM !== "DELETE_UNUSED_COVERS") {
    throw new Error("Set COVER_MAINTENANCE_CONFIRM=DELETE_UNUSED_COVERS to apply the previewed cleanup.");
  }

  const publicStoragePrefix = `${process.env.SUPABASE_URL}/storage/v1/object/public/${BUCKET}/`;
  const albumsByKey = new Map(albums.map((album) => [album.mb_release_group_id, album]));
  for (let start = 0; start < remove.length; start += 100) {
    const batch = remove.slice(start, start + 100);
    const keys = batch.map(({ name }) => name);
    const idsWithStoredCovers = batch
      .map(({ name }) => albumsByKey.get(name))
      .filter((album): album is NonNullable<typeof album> =>
        Boolean(album?.cover_url?.startsWith(publicStoragePrefix))
      )
      .map(({ id }) => id);
    if (idsWithStoredCovers.length) {
      const { error } = await supabase.from("albums").update({ cover_url: null }).in("id", idsWithStoredCovers);
      if (error) throw new Error(`Could not clear removed cover URLs: ${error.message}`);
    }
    const { error } = await supabase.storage.from(BUCKET).remove(keys);
    if (error) throw new Error(`Could not remove a cover batch: ${error.message}`);
  }

  for (let start = 0; start < keep.length; start += 20) {
    const batch = keep.slice(start, start + 20);
    for (const file of batch) {
      const { data, error } = await supabase.storage.from(BUCKET).download(file.name);
      if (error || !data) throw new Error(`Could not download ${file.name}: ${error?.message ?? "missing file"}`);
      const optimized = await sharp(Buffer.from(await data.arrayBuffer()), { limitInputPixels: 110_000_000 })
        .rotate()
        .resize(600, 600, { fit: "inside", withoutEnlargement: true })
        .webp({ quality: 82, effort: 5 })
        .toBuffer();
      const { error: uploadError } = await supabase.storage.from(BUCKET).upload(file.name, optimized, {
        contentType: "image/webp",
        upsert: true,
      });
      if (uploadError) throw new Error(`Could not replace ${file.name}: ${uploadError.message}`);
    }
  }
  console.log(`Optimized ${keep.length} retained cover(s) and removed ${remove.length} unused cover(s).`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Cover maintenance failed");
  process.exitCode = 1;
});
