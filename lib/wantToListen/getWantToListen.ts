import type { SupabaseClient } from "@supabase/supabase-js";

export type WantToListenEntry = {
  id: string;
  createdAt: string;
  mbReleaseGroupId: string;
  title: string;
  artist: string;
  coverUrl: string | null;
};

type WantRow = {
  id: string;
  created_at: string;
  albums: {
    mb_release_group_id: string;
    title: string;
    artist: string;
    cover_url: string | null;
  };
};

export async function getWantToListen(
  userId: string,
  { supabase }: { supabase: SupabaseClient }
): Promise<WantToListenEntry[]> {
  const { data, error } = await supabase
    .from("want_to_listen")
    .select("id, created_at, albums ( mb_release_group_id, title, artist, cover_url )")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(`Could not load want-to-listen albums: ${error.message}`);

  return (data as unknown as WantRow[]).map((row) => ({
    id: row.id,
    createdAt: row.created_at,
    mbReleaseGroupId: row.albums.mb_release_group_id,
    title: row.albums.title,
    artist: row.albums.artist,
    coverUrl: row.albums.cover_url,
  }));
}