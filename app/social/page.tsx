import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getFriends } from "@/lib/friendships/getFriends";
import { getActivityFeed } from "@/lib/social/getActivityFeed";
import { getPendingRequests } from "@/lib/friendships/getPendingRequests";
import { SocialPageContent } from "./SocialPageContent";
import { TopNav } from "../TopNav";

export default async function SocialPage() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const admin = createAdminSupabaseClient();
  const [friends, feedRows, { data: profile }, pendingRequests] = await Promise.all([
    getFriends(user.id, { supabase: admin }),
    getActivityFeed(user.id, { supabase: admin, limit: 21 }),
    admin.from("users").select("username, avatar_url").eq("id", user.id).single(),
    getPendingRequests(user.id, { supabase: admin }),
  ]);
  const initialItems = feedRows.slice(0, 20);

  return (
    <>
      <TopNav
        active="social"
        username={profile?.username ?? user.email ?? "Account"}
        avatarUrl={profile?.avatar_url ?? null}
        pendingRequests={pendingRequests}
      />
      <main className="flex flex-1 justify-center p-[16px]">
        <div className="flex w-full max-w-2xl flex-col gap-[18px] py-[28px]">
          <h1 className="font-heading text-[22px] font-bold text-text-primary">Social</h1>
          <SocialPageContent initialItems={initialItems} initialHasMore={feedRows.length > 20} friends={friends} />
        </div>
      </main>
    </>
  );
}
