import { notFound } from "next/navigation";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { findUserByUsername } from "@/lib/users/findUserByUsername";
import { getProfileGrid } from "@/lib/ratings/getProfileGrid";
import { getRatingStats } from "@/lib/ratings/getRatingStats";
import { ProfileGrid } from "../../ProfileGrid";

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

  const [grid, stats] = await Promise.all([
    getProfileGrid(profileUser.id, { supabase: admin, limit: 41 }),
    getRatingStats(profileUser.id, { supabase: admin }),
  ]);

  return (
    <main className="mx-auto flex w-full max-w-screen-2xl flex-1 flex-col items-center gap-[12px] px-[16px] py-[16px] sm:px-[22px] lg:gap-[14px] lg:px-[28px] lg:py-[20px]">
      <p className="w-full font-heading text-[18px] font-semibold text-text-primary">
        {profileUser.username}
      </p>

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
