import type { SupabaseClient } from "@supabase/supabase-js";
import sharp from "sharp";

export type CoverArtMirror = {
  mirror: (
    coverArtUrl: string,
    mbReleaseGroupId: string,
    deps: { supabase: SupabaseClient }
  ) => Promise<string | null>;
};

const BUCKET = "covers";

export function createCoverArtMirror(fetchImpl: typeof fetch): CoverArtMirror {
  return {
    async mirror(
      coverArtUrl: string,
      mbReleaseGroupId: string,
      { supabase }: { supabase: SupabaseClient }
    ): Promise<string | null> {
      try {
        const response = await fetchImpl(coverArtUrl);
        if (!response.ok) return null;

        const source = Buffer.from(await response.arrayBuffer());
        if (source.byteLength === 0 || source.byteLength > 50 * 1024 * 1024) return null;

        const optimized = await sharp(source, { limitInputPixels: 110_000_000 })
          .rotate()
          .resize(600, 600, { fit: "inside", withoutEnlargement: true })
          .webp({ quality: 82, effort: 5 })
          .toBuffer();
        const { error } = await supabase.storage
          .from(BUCKET)
          .upload(mbReleaseGroupId, optimized, {
            contentType: "image/webp",
            upsert: true,
          });
        if (error) return null;

        return supabase.storage.from(BUCKET).getPublicUrl(mbReleaseGroupId).data.publicUrl;
      } catch {
        // A mirroring failure is never fatal to a search — fall back to none.
        return null;
      }
    },
  };
}
