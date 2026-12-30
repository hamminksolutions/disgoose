import type { SupabaseClient } from "@supabase/supabase-js";
import { createCoverArtClient } from "./coverArtClient";
import { createCoverArtMirror } from "./coverArtMirror";

const fetchCover: typeof fetch = (input, init) =>
  fetch(input, { ...init, signal: AbortSignal.timeout(5_000) });

export async function persistAlbumCover(
  mbReleaseGroupId: string,
  currentCoverUrl: string | null,
  { supabase }: { supabase: SupabaseClient }
): Promise<void> {
  const projectUrl = process.env.SUPABASE_URL;
  if (
    projectUrl &&
    currentCoverUrl?.startsWith(`${projectUrl}/storage/v1/object/public/covers/`)
  ) return;

  const coverArt = createCoverArtClient(fetchCover);
  const sourceUrl = currentCoverUrl ?? await coverArt.getCoverUrl(mbReleaseGroupId);
  if (!sourceUrl) return;

  try {
    if (new URL(sourceUrl).hostname !== "coverartarchive.org") return;
  } catch {
    return;
  }

  const mirroredUrl = await createCoverArtMirror(fetchCover).mirror(
    sourceUrl,
    mbReleaseGroupId,
    { supabase }
  );
  if (!mirroredUrl) return;

  let update = supabase.from("albums").update({ cover_url: mirroredUrl })
    .eq("mb_release_group_id", mbReleaseGroupId);
  update = currentCoverUrl === null
    ? update.is("cover_url", null)
    : update.eq("cover_url", currentCoverUrl);
  await update;
}
