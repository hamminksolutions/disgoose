import type { SupabaseClient } from "@supabase/supabase-js";

export type RatingInsights = {
  scoreDistribution: { label: string; count: number }[];
  topArtists: { artist: string; count: number; avgScore: number }[];
};

/** Small profile summaries derived only from rating and cached artist fields. */
export async function getRatingInsights(
  userId: string,
  { supabase }: { supabase: SupabaseClient }
): Promise<RatingInsights> {
  const { data, error } = await supabase
    .from("ratings")
    .select("score, albums ( artist )")
    .eq("user_id", userId);
  if (error) throw new Error(`Could not load rating insights: ${error.message}`);

  const rows = data as unknown as { score: number; albums: { artist: string } }[];
  const scoreDistribution = Array.from({ length: 10 }, (_, index) => ({
    label: index === 9 ? "10.0" : `${index + 1}.0–${index + 1}.9`,
    count: 0,
  }));
  const artistScores = new Map<string, number[]>();
  for (const row of rows ?? []) {
    const bucket = Math.min(9, Math.floor((row.score - 10) / 10));
    scoreDistribution[bucket].count += 1;
    const artistRatings = artistScores.get(row.albums.artist) ?? [];
    artistRatings.push(row.score);
    artistScores.set(row.albums.artist, artistRatings);
  }

  const topArtists = [...artistScores.entries()]
    .map(([artist, scores]) => ({
      artist,
      count: scores.length,
      avgScore: scores.reduce((sum, score) => sum + score, 0) / scores.length,
    }))
    .sort((a, b) => b.count - a.count || b.avgScore - a.avgScore || a.artist.localeCompare(b.artist))
    .slice(0, 5);

  return { scoreDistribution, topArtists };
}