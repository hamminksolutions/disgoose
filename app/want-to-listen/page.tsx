import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getWantToListen } from "@/lib/wantToListen/getWantToListen";
import { getPendingRequests } from "@/lib/friendships/getPendingRequests";
import { TopNav } from "../TopNav";
import { WantToListenList } from "./WantToListenList";

export default async function WantToListenPage() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const admin = createAdminSupabaseClient();
  const [{ data: profile }, items, pendingRequests] = await Promise.all([
    admin.from("users").select("username, avatar_url").eq("id", user.id).single(),
    getWantToListen(user.id, { supabase: admin }),
    getPendingRequests(user.id, { supabase: admin }),
  ]);

  return (
    <>
      <TopNav
        active="want-to-listen"
        username={profile?.username ?? user.email ?? "Account"}
        avatarUrl={profile?.avatar_url ?? null}
        pendingRequests={pendingRequests}
      />
      <main className="flex flex-1 justify-center p-[16px]">
        <div className="w-full max-w-2xl py-[28px]">
          <div className="mb-[16px] flex items-end justify-between gap-[12px]">
            <div>
              <h1 className="font-heading text-[22px] font-bold text-text-primary">Want to listen</h1>
              <p className="mt-[4px] text-[13px] text-text-muted">A private list of albums you want to hear.</p>
            </div>
            <span className="shrink-0 text-[12px] text-text-muted">{items.length} {items.length === 1 ? "album" : "albums"}</span>
          </div>
          <WantToListenList initialItems={items} />
        </div>
      </main>
    </>
  );
}
