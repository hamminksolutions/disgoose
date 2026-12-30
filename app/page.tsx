import Link from "next/link";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getProfileGrid } from "@/lib/ratings/getProfileGrid";
import { getRatingStats } from "@/lib/ratings/getRatingStats";
import { getRatingInsights } from "@/lib/ratings/getRatingInsights";
import type { SortBy } from "@/lib/ratings/getAllRatings";
import { getPendingRequests } from "@/lib/friendships/getPendingRequests";
import { ProfileGrid } from "./ProfileGrid";
import { ProfileHeader } from "./ProfileHeader";
import { ProfileInsights } from "./ProfileInsights";
import { FriendRequestsBell } from "./FriendRequestsBell";
import { TopNav } from "./TopNav";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ sortBy?: string }>;
}) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <main className="flex flex-1 items-center justify-center p-[16px]">
        <div className="flex flex-col items-center gap-[16px] text-center">
          <h1 className="font-heading text-[26px] font-bold text-text-primary">Disgoose</h1>
          <p className="text-[14px] text-text-secondary">
            Rate albums, see your taste as a grid of covers.
          </p>
          <div className="flex gap-[12px]">
            <Link
              href="/login"
              className="rounded-md border border-border px-[16px] py-[10px] text-[14px] text-text-primary"
            >
              Log in
            </Link>
            <Link
              href="/register"
              className="rounded-md bg-accent px-[16px] py-[10px] text-[14px] font-semibold text-canvas"
            >
              Create account
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const params = await searchParams;
  const sortBy: SortBy = params.sortBy === "newest" ? "newest" : "highest_rated";
  const admin = createAdminSupabaseClient();
  const [{ data: profile }, grid, stats, insights, pendingRequests] = await Promise.all([
    admin.from("users").select("username, avatar_url, created_at").eq("id", user.id).single(),
    getProfileGrid(user.id, { supabase: admin, sortBy, limit: 41 }),
    getRatingStats(user.id, { supabase: admin }),
    getRatingInsights(user.id, { supabase: admin }),
    getPendingRequests(user.id, { supabase: admin }),
  ]);

  const collectingSince = profile?.created_at
    ? new Date(profile.created_at).getFullYear()
    : null;

  return (
    <>
      <TopNav
        active="profile"
        username={profile?.username ?? user.email ?? "Account"}
        avatarUrl={profile?.avatar_url ?? null}
      />
      <main className="mx-auto flex w-full max-w-screen-xl flex-1 flex-col items-center gap-[12px] px-[16px] py-[16px] sm:px-[22px] lg:gap-[14px] lg:px-[28px] lg:py-[20px]">
        <div className="flex w-full items-center justify-between gap-[12px]">
          <p className="min-w-0 truncate font-heading text-[18px] font-semibold text-text-primary">
            {profile?.username ?? user.email}
          </p>
          <FriendRequestsBell initialRequests={pendingRequests} />
        </div>

        {profile?.username && (
          <ProfileHeader
            username={profile.username}
            avatarUrl={profile.avatar_url}
            collectingSince={collectingSince}
            stats={stats}
          />
        )}

        {profile?.username && <ProfileInsights stats={stats} insights={insights} />}

        {grid.length > 0 && (
          <div className="flex w-full items-center justify-between">
            <p className="font-heading text-[16px] font-bold text-text-secondary">Grid</p>
            <div className="flex gap-[6px] rounded-full border border-border bg-surface p-[6px]">
              <Link
                href="/?sortBy=newest"
                className={`rounded-full px-[14px] py-[7px] text-[13px] font-semibold ${
                  sortBy === "newest" ? "bg-accent text-canvas" : "text-text-secondary"
                }`}
              >
                New
              </Link>
              <Link
                href="/?sortBy=highest_rated"
                className={`rounded-full px-[14px] py-[7px] text-[13px] font-semibold ${
                  sortBy === "highest_rated" ? "bg-accent text-canvas" : "text-text-secondary"
                }`}
              >
                Highest rated
              </Link>
            </div>
          </div>
        )}

        <ProfileGrid
          key={sortBy}
          entries={grid.slice(0, 40)}
          hasMore={stats.count > 40}
          username={profile?.username ?? user.email ?? ""}
          sortBy={sortBy}
        />
      </main>
    </>
  );
}
