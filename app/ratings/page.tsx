import Link from "next/link";
import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getAllRatings, type SortBy } from "@/lib/ratings/getAllRatings";
import { RatingsList } from "./RatingsList";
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
  const [{ items, totalCount }, { data: profile }] = await Promise.all([
    getAllRatings(
      user.id,
      { page, pageSize: PAGE_SIZE, sortBy, wantToOwnOnly },
      { supabase: admin }
    ),
    admin.from("users").select("username, avatar_url").eq("id", user.id).single(),
  ]);
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  return (
    <>
      <TopNav
        active="ratings"
        username={profile?.username ?? user.email ?? "Account"}
        avatarUrl={profile?.avatar_url ?? null}
      />
      <main className="flex flex-1 justify-center p-[16px]">
      <div className="w-full max-w-2xl py-[28px]">
        <h1 className="mb-[16px] font-heading text-[22px] font-bold text-text-primary">
          All ratings
        </h1>

        <div className="mb-[14px] flex flex-wrap gap-[8px]">
          <Link
            href={`/ratings?sortBy=newest${filterQuery}`}
            className={`rounded-full border px-[12px] py-[6px] text-[13px] ${
              sortBy === "newest" ? "border-accent bg-accent text-canvas" : "border-border text-text-secondary"
            }`}
          >
            Newest first
          </Link>
          <Link
            href={`/ratings?sortBy=highest_rated${filterQuery}`}
            className={`rounded-full border px-[12px] py-[6px] text-[13px] ${
              sortBy === "highest_rated"
                ? "border-accent bg-accent text-canvas"
                : "border-border text-text-secondary"
            }`}
          >
            Highest rated
          </Link>
          <Link
            href={wantToOwnOnly ? `/ratings?sortBy=${sortBy}` : `/ratings?sortBy=${sortBy}&wantToOwn=1`}
            aria-pressed={wantToOwnOnly}
            className={`rounded-full border px-[12px] py-[6px] text-[13px] ${wantToOwnOnly ? "border-accent bg-accent text-canvas" : "border-border text-text-secondary"}`}
          >
            Want to own
          </Link>
        </div>

        <RatingsList items={items} />

        <div className="mt-[16px] flex items-center justify-center gap-[12px]">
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
        </div>
      </div>
      </main>
    </>
  );
}
