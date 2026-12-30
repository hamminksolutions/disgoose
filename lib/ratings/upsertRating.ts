import type { SupabaseClient } from "@supabase/supabase-js";
import { normalizePhysicalFormats, type PhysicalFormat } from "./physicalFormat";

export type ListenMethod = "streaming" | "cd" | "vinyl" | "other";

export type UpsertRatingInput = {
  userId: string;
  albumId: string;
  score: number; // tenths, e.g. 85 = 8.5
  listenMethod: ListenMethod;
  reviewText?: string | null;
  ownedFormats?: PhysicalFormat[];
  wantToOwnFormat?: PhysicalFormat | null;
};

export type Rating = {
  id: string;
  userId: string;
  albumId: string;
  score: number;
  listenMethod: ListenMethod;
  reviewText: string | null;
  ownedFormats: PhysicalFormat[];
  wantToOwnFormat: PhysicalFormat | null;
};

export async function upsertRating(
  {
    userId,
    albumId,
    score,
    listenMethod,
    reviewText = null,
    ownedFormats = [],
    wantToOwnFormat = null,
  }: UpsertRatingInput,
  { supabase }: { supabase: SupabaseClient }
): Promise<Rating> {
  if (score < 10 || score > 100) {
    throw new Error("Score must be between 1.0 and 10.0");
  }
  if (reviewText && reviewText.length > 2000) {
    throw new Error("Review must be 2000 characters or fewer");
  }
  const effectiveOwnedFormats = normalizePhysicalFormats(ownedFormats);
  const effectiveWantToOwnFormat =
    wantToOwnFormat && effectiveOwnedFormats.includes(wantToOwnFormat) ? null : wantToOwnFormat;

  const { data, error } = await supabase
    .from("ratings")
    .upsert(
      {
        user_id: userId,
        album_id: albumId,
        score,
        listen_method: listenMethod,
        review_text: reviewText,
        owned_formats: effectiveOwnedFormats,
        want_to_own_format: effectiveWantToOwnFormat,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,album_id" }
    )
    .select()
    .single();

  if (error) {
    throw new Error(`Could not save rating: ${error.message}`);
  }

  return {
    id: data.id,
    userId: data.user_id,
    albumId: data.album_id,
    score: data.score,
    listenMethod: data.listen_method,
    reviewText: data.review_text,
    ownedFormats: data.owned_formats,
    wantToOwnFormat: data.want_to_own_format,
  };
}
