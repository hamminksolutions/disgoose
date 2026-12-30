import type { SupabaseClient } from "@supabase/supabase-js";
import type { GridEntry } from "./getProfileGrid";
import type { ListenMethod } from "./upsertRating";
import type { PhysicalFormat } from "./physicalFormat";

export type SortBy = "newest" | "highest_rated";

export type GetAllRatingsOptions = {
  page: number;
  pageSize: number;
  sortBy: SortBy;
  wantToOwnOnly?: boolean;
};

export type AllRatingEntry = GridEntry & {
  ownedFormats: PhysicalFormat[];
  wantToOwnFormat: PhysicalFormat | null;
};

export type PaginatedRatings = {
  items: AllRatingEntry[];
  totalCount: number;
  page: number;
  pageSize: number;
};

type RatingRow = {
  id: string;
  created_at: string;
  score: number;
  listen_method: ListenMethod;
  owned_formats: PhysicalFormat[];
  want_to_own_format: PhysicalFormat | null;
  albums: {
    mb_release_group_id: string;
    title: string;
    artist: string;
    cover_url: string | null;
  };
};

export async function getAllRatings(
  userId: string,
  { page, pageSize, sortBy, wantToOwnOnly = false }: GetAllRatingsOptions,
  { supabase }: { supabase: SupabaseClient }
): Promise<PaginatedRatings> {
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from("ratings")
    .select(
      "id, created_at, score, listen_method, owned_formats, want_to_own_format, albums ( mb_release_group_id, title, artist, cover_url )",
      { count: "exact" }
    )
    .eq("user_id", userId);

  if (wantToOwnOnly) query = query.not("want_to_own_format", "is", null);

  query =
    sortBy === "highest_rated"
      ? query.order("score", { ascending: false }).order("created_at", { ascending: false }).order("id", { ascending: false })
      : query.order("created_at", { ascending: false }).order("id", { ascending: false });

  const { data, count, error } = await query.range(from, to);

  if (error) {
    throw new Error(`Could not load ratings: ${error.message}`);
  }

  const items = (data as unknown as RatingRow[]).map((row) => ({
    ratingId: row.id,
    createdAt: row.created_at,
    score: row.score,
    listenMethod: row.listen_method,
    owned: row.owned_formats.length > 0,
    ownedFormats: row.owned_formats,
    wantToOwnFormat: row.want_to_own_format,
    mbReleaseGroupId: row.albums.mb_release_group_id,
    title: row.albums.title,
    artist: row.albums.artist,
    coverUrl: row.albums.cover_url,
  }));

  return { items, totalCount: count ?? 0, page, pageSize };
}
