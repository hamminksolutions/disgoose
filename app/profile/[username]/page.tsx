import { notFound } from "next/navigation";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { findUserByUsername } from "@/lib/users/findUserByUsername";
import { getProfileGrid } from "@/lib/ratings/getProfileGrid";
import { getRatingStats } from "@/lib/ratings/getRatingStats";
import { getRatingInsights } from "@/lib/ratings/getRatingInsights";
import { ProfileGrid } from "../../ProfileGrid";
import { ProfileHeader } from "../../ProfileHeader";
import { ProfileInsights } from "../../ProfileInsights";

export default async function PublicProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const admin = createAdminSupabaseClient();

  const profileUser = await findUserByUsername(username, { supabase: admin });
  if (!profileUser) {
    notFound();
  }

  const [{ data: profile }, grid, stats, insights] = await Promise.all([
    admin.from("users").select("username, avatar_url, created_at").eq("id", profileUser.id).single(),
    getProfileGrid(profileUser.id, { supabase: admin, limit: 41 }),
    getRatingStats(profileUser.id, { supabase: admin }),
    getRatingInsights(profileUser.id, { supabase: admin }),
  ]);

  const collectingSince = profile?.created_at ? new Date(profile.created_at).getFullYear() : null;

  return (
    <main className="mx-auto flex w-full max-w-screen-xl flex-1 flex-col items-center gap-[12px] px-[16px] py-[16px] sm:px-[22px] lg:gap-[14px] lg:px-[28px] lg:py-[20px]">
      <p className="w-full font-heading text-[18px] font-semibold text-text-primary">
        {profileUser.username}
      </p>

      <ProfileHeader
        username={profileUser.username}
        avatarUrl={profile?.avatar_url ?? null}
        collectingSince={collectingSince}
        stats={stats}
      />
      <ProfileInsights stats={stats} insights={insights} />

      <ProfileGrid
        key={profileUser.username}
        entries={grid.slice(0, 40)}
        hasMore={stats.count > 40}
        username={profileUser.username}
        readOnly
      />
    </main>
  );
}