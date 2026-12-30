import Link from "next/link";
import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getAllRatings, type SortBy } from "@/lib/ratings/getAllRatings";
import { getPendingRequests } from "@/lib/friendships/getPendingRequests";
import { RatingsList } from "./RatingsList";
import { RatingsControls } from "./RatingsControls";
import { TopNav } from "../TopNav";

const PAGE_SIZE = 20;

export default async function RatingsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; sortBy?: string; wantToOwn?: string }>;
}) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const params = await searchParams;
  const page = Math.max(1, parseInt(params.page ?? "1", 10) || 1);
  const sortBy: SortBy = params.sortBy === "highest_rated" ? "highest_rated" : "newest";
  const wantToOwnOnly = params.wantToOwn === "1";
  const filterQuery = wantToOwnOnly ? "&wantToOwn=1" : "";

  const admin = createAdminSupabaseClient();
  const [{ items, totalCount }, { data: profile }, pendingRequests] = await Promise.all([
    getAllRatings(
      user.id,
      { page, pageSize: PAGE_SIZE, sortBy, wantToOwnOnly },
      { supabase: admin }
    ),
    admin.from("users").select("username, avatar_url").eq("id", user.id).single(),
    getPendingRequests(user.id, { supabase: admin }),
  ]);
  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  return (
    <>
      <TopNav
        active="ratings"
        username={profile?.username ?? user.email ?? "Account"}
        avatarUrl={profile?.avatar_url ?? null}
        pendingRequests={pendingRequests}
      />
      <main className="flex flex-1 justify-center p-[16px]">
      <div className="w-full max-w-2xl py-[28px]">
        <h1 className="mb-[16px] font-heading text-[22px] font-bold text-text-primary">
          All ratings
        </h1>

        <RatingsControls sortBy={sortBy} wantToOwnOnly={wantToOwnOnly} />

        <RatingsList
          items={items}
          startRank={(page - 1) * PAGE_SIZE + 1}
          showRank={sortBy === "highest_rated"}
          emptyMessage={
            wantToOwnOnly
              ? "No rated albums are marked Want to own yet."
              : "No ratings yet."
          }
        />

        {totalPages > 0 && <div className="mt-[16px] flex items-center justify-center gap-[12px]">
          {page > 1 && (
            <Link
              href={`/ratings?sortBy=${sortBy}${filterQuery}&page=${page - 1}`}
              className="text-[13px] text-accent"
            >
              ← Previous
            </Link>
          )}
          <span className="text-[13px] text-text-muted">
            Page {page} of {totalPages}
          </span>
          {page < totalPages && (
            <Link
              href={`/ratings?sortBy=${sortBy}${filterQuery}&page=${page + 1}`}
              className="text-[13px] text-accent"
            >
              Next →
            </Link>
          )}
        </div>}
      </div>
      </main>
    </>
  );
}
