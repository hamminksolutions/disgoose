import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getPendingRequests } from "@/lib/friendships/getPendingRequests";
import { RateForm } from "./RateForm";
import { TopNav } from "../TopNav";

export default async function RatePage({
  searchParams,
}: {
  searchParams: Promise<{ album?: string }>;
}) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }
  const params = await searchParams;
  const admin = createAdminSupabaseClient();
  const [{ data: profile }, { data: album }, pendingRequests] = await Promise.all([
    admin
    .from("users")
    .select("username, avatar_url")
    .eq("id", user.id)
    .single(),
    params.album && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(params.album)
      ? admin.from("albums").select("mb_release_group_id, title, artist, cover_url").eq("mb_release_group_id", params.album).maybeSingle()
      : Promise.resolve({ data: null }),
    getPendingRequests(user.id, { supabase: admin }),
  ]);

  return (
    <>
      <TopNav
        username={profile?.username ?? user.email ?? "Account"}
        avatarUrl={profile?.avatar_url ?? null}
        pendingRequests={pendingRequests}
      />
      <main className="flex flex-1 justify-center p-[16px]">
        <div className="w-full max-w-lg py-[28px]">
          <h1 className="mb-[16px] font-heading text-[22px] font-bold text-text-primary">
            Add a rating
          </h1>
          <RateForm initialAlbum={album ? {
            mbReleaseGroupId: album.mb_release_group_id,
            title: album.title,
            artist: album.artist,
            coverUrl: album.cover_url,
          } : null} />
        </div>
      </main>
    </>
  );
}
