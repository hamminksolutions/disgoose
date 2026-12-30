import type { SupabaseClient } from "@supabase/supabase-js";
import type { ListenMethod } from "./upsertRating";
import type { PhysicalFormat } from "./physicalFormat";
import type { SortBy } from "./getAllRatings";

export type GridEntry = {
  ratingId: string;
  createdAt: string;
  score: number;
  listenMethod: ListenMethod;
  owned: boolean;
  mbReleaseGroupId: string;
  title: string;
  artist: string;
  coverUrl: string | null;
};

type RatingRow = {
  id: string;
  created_at: string;
  score: number;
  listen_method: ListenMethod;
  owned_formats: PhysicalFormat[];
  albums: {
    mb_release_group_id: string;
    title: string;
    artist: string;
    cover_url: string | null;
  };
};

export async function getProfileGrid(
  userId: string,
  {
    supabase,
    sortBy = "newest",
    limit = 40,
    offset = 0,
  }: { supabase: SupabaseClient; sortBy?: SortBy; limit?: number; offset?: number }
): Promise<GridEntry[]> {
  let query = supabase
    .from("ratings")
    .select(
      "id, created_at, score, listen_method, owned_formats, albums ( mb_release_group_id, title, artist, cover_url )"
    )
    .eq("user_id", userId);

  query = sortBy === "highest_rated"
    ? query.order("score", { ascending: false }).order("created_at", { ascending: false }).order("id", { ascending: false })
    : query.order("created_at", { ascending: false }).order("id", { ascending: false });

  const { data, error } = await query.range(offset, offset + limit - 1);

  if (error) {
    throw new Error(`Could not load profile grid: ${error.message}`);
  }

  return (data as unknown as RatingRow[]).map((row) => ({
    ratingId: row.id,
    createdAt: row.created_at,
    score: row.score,
    listenMethod: row.listen_method,
    owned: row.owned_formats.length > 0,
    mbReleaseGroupId: row.albums.mb_release_group_id,
    title: row.albums.title,
    artist: row.albums.artist,
    coverUrl: row.albums.cover_url,
  }));
}
