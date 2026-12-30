"use client";

import { useState } from "react";
import Link from "next/link";
import type { GridEntry } from "@/lib/ratings/getProfileGrid";
import type { SortBy } from "@/lib/ratings/getAllRatings";
import { formatScore } from "@/lib/ratings/formatScore";
import { ListenMethodIcon } from "./ListenMethod";
import { OwnedRing } from "./Owned";
import { RatingModal } from "./RatingModal";
import { PublicRatingModal } from "./PublicRatingModal";

/** `readOnly` renders the public, non-owner view — no edit/delete affordances in the popup. */
export function ProfileGrid({
  entries,
  hasMore = false,
  username,
  sortBy = "newest",
  readOnly = false,
}: {
  entries: GridEntry[];
  hasMore?: boolean;
  username: string;
  sortBy?: SortBy;
  readOnly?: boolean;
}) {
  const [openRatingId, setOpenRatingId] = useState<string | null>(null);
  const [visibleEntries, setVisibleEntries] = useState(entries);
  const [moreAvailable, setMoreAvailable] = useState(hasMore);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  async function loadMore() {
    if (loadingMore || !moreAvailable) return;
    setLoadingMore(true);
    setLoadError(null);
    try {
      const response = await fetch(
        `/api/profile-grid?username=${encodeURIComponent(username)}&offset=${visibleEntries.length}&sortBy=${sortBy}`
      );
      if (!response.ok) throw new Error("Could not load more albums. Please try again.");
      const page = (await response.json()) as { entries: GridEntry[]; hasMore: boolean };
      setVisibleEntries((current) => [...current, ...page.entries]);
      setMoreAvailable(page.hasMore);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Could not load more albums.");
    } finally {
      setLoadingMore(false);
    }
  }

  if (entries.length === 0) {
    return (
      <div className="flex w-full flex-col items-center gap-[8px] rounded-xl border border-dashed border-border bg-surface py-[28px] text-center">
        <div className="relative mb-[10px] h-[52px] w-[52px] rounded-full bg-accent">
          <div className="absolute left-[16px] top-[8px] h-[20px] w-[20px] rounded-full bg-canvas" />
        </div>
        <p className="font-heading text-[16px] font-semibold text-text-primary">
          {readOnly ? "This grid is empty — for now" : "Your grid is empty — for now"}
        </p>
        <p className="max-w-xs text-[13px] text-text-muted">
          {readOnly
            ? "No albums rated yet."
            : "Rate your first album and it'll show up here."}
        </p>
        {!readOnly && (
          <Link
            href="/rate"
            className="mt-[10px] rounded-full bg-accent px-[22px] py-[12px] text-[14px] font-bold text-canvas"
          >
            Add your first album
          </Link>
        )}
      </div>
    );
  }

  return (
    <>
      <div className="mx-auto grid w-full max-w-screen-xl grid-cols-4 gap-[6px] sm:grid-cols-5 sm:gap-[10px] md:grid-cols-8">
        {visibleEntries.map((entry) => (
          <button
            key={entry.ratingId}
            type="button"
            onClick={() => setOpenRatingId(entry.ratingId)}
            aria-label={`View rating for ${entry.title} by ${entry.artist}`}
            className="group relative aspect-square overflow-hidden rounded-md bg-surface-raised text-left"
          >
            {entry.coverUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={entry.coverUrl}
                alt={`${entry.title} by ${entry.artist}`}
                loading="lazy"
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center px-[6px] text-center text-[10px] text-text-muted">
                {entry.title}
              </div>
            )}
            <span className="absolute left-[6px] top-[6px] flex items-center justify-center rounded-full bg-canvas/70 p-[2px]">
              <ListenMethodIcon listenMethod={entry.listenMethod} size={12} />
            </span>
            <span className="absolute bottom-[6px] right-[6px] rounded-full bg-accent px-[7px] py-[2px] text-[12px] font-semibold text-canvas">
              {formatScore(entry.score)}
            </span>
            {entry.owned && <OwnedRing />}
          </button>
        ))}
      </div>

      {(moreAvailable || loadError) && (
        <div className="mx-auto flex w-full max-w-screen-xl flex-col items-center gap-[8px] py-[8px]">
          <button
            type="button"
            onClick={loadMore}
            disabled={loadingMore}
            className="rounded-full border border-border px-[18px] py-[9px] text-[13px] font-semibold text-text-secondary hover:border-accent hover:text-text-primary disabled:opacity-60"
          >
            {loadingMore ? "Loading albums…" : "Show more albums"}
          </button>
          {loadError && (
            <p role="alert" className="text-[12px] text-text-muted">
              {loadError}
            </p>
          )}
        </div>
      )}

      {openRatingId &&
        (readOnly ? (
          <PublicRatingModal ratingId={openRatingId} onClose={() => setOpenRatingId(null)} />
        ) : (
          <RatingModal ratingId={openRatingId} onClose={() => setOpenRatingId(null)} />
        ))}
    </>
  );
}
