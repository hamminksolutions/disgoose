import type { SupabaseClient } from "@supabase/supabase-js";
import type { ListenMethod } from "@/lib/ratings/upsertRating";
import type { PhysicalFormat } from "@/lib/ratings/physicalFormat";

export type RatingActivityEvent = {
  id: string;
  actorId: string;
  username: string;
  avatarUrl: string | null;
  ratingId: string | null;
  albumId: string | null;
  albumTitle: string;
  albumArtist: string;
  albumCoverUrl: string | null;
  eventType: "rating_added" | "rating_updated" | "ownership_changed" | "rating_removed";
  listenMethod: ListenMethod;
  oldScore: number | null;
  newScore: number | null;
  scoreChanged: boolean;
  reviewChanged: boolean;
  reviewText: string | null;
  ownedAdded: PhysicalFormat[];
  ownedRemoved: PhysicalFormat[];
  rankSnapshot: number | null;
  artistRatingNumber: number | null;
  revisionNumber: number | null;
  occurredAt: string;
};

type ActivityRow = {
  id: string;
  actor_id: string;
  username: string;
  avatar_url: string | null;
  rating_id: string | null;
  album_id: string | null;
  album_title: string;
  album_artist: string;
  album_cover_url: string | null;
  event_type: RatingActivityEvent["eventType"];
  listen_method: ListenMethod;
  old_score: number | null;
  new_score: number | null;
  score_changed: boolean;
  review_changed: boolean;
  review_text: string | null;
  owned_added: PhysicalFormat[];
  owned_removed: PhysicalFormat[];
  rank_snapshot: number | null;
  artist_rating_number: number | null;
  revision_number: number | null;
  occurred_at: string;
};

export async function getActivityFeed(
  viewerId: string,
  { supabase, offset = 0, limit = 21 }: { supabase: SupabaseClient; offset?: number; limit?: number }
): Promise<RatingActivityEvent[]> {
  const { data, error } = await supabase.rpc("get_friends_activity_feed", {
    p_viewer_id: viewerId,
    p_limit: limit,
    p_offset: offset,
  });
  if (error) throw new Error(`Could not load activity feed: ${error.message}`);

  return ((data ?? []) as unknown as ActivityRow[]).map((row) => ({
    id: row.id,
    actorId: row.actor_id,
    username: row.username,
    avatarUrl: row.avatar_url,
    ratingId: row.rating_id,
    albumId: row.album_id,
    albumTitle: row.album_title,
    albumArtist: row.album_artist,
    albumCoverUrl: row.album_cover_url,
    eventType: row.event_type,
    listenMethod: row.listen_method,
    oldScore: row.old_score,
    newScore: row.new_score,
    scoreChanged: row.score_changed,
    reviewChanged: row.review_changed,
    reviewText: row.review_text,
    ownedAdded: row.owned_added ?? [],
    ownedRemoved: row.owned_removed ?? [],
    rankSnapshot: row.rank_snapshot,
    artistRatingNumber: row.artist_rating_number,
    revisionNumber: row.revision_number,
    occurredAt: row.occurred_at,
  }));
}
