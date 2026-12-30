"use client";

import { useState } from "react";
import type { AllRatingEntry } from "@/lib/ratings/getAllRatings";
import { ListenMethodBadge } from "../ListenMethod";
import { OwnedFormatsBadge } from "../Owned";
import { physicalFormatLabel } from "@/lib/ratings/physicalFormat";
import { RatingModal } from "../RatingModal";

function formatScore(score: number) {
  return (score / 10).toFixed(1);
}

const ratedDateFormatter = new Intl.DateTimeFormat("en", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export function RatingsList({
  items,
  startRank = 1,
  showRank = false,
  emptyMessage = "No ratings yet.",
}: {
  items: AllRatingEntry[];
  startRank?: number;
  showRank?: boolean;
  emptyMessage?: string;
}) {
  const [openRatingId, setOpenRatingId] = useState<string | null>(null);

  if (items.length === 0) {
    return <p className="text-[13px] text-text-muted">{emptyMessage}</p>;
  }

  return (
    <>
      <ul className="flex flex-col gap-[6px]">
        {items.map((entry, index) => {
          const rank = startRank + index;
          return (
            <li key={entry.ratingId}>
              <button
                type="button"
                onClick={() => setOpenRatingId(entry.ratingId)}
                className="grid w-full grid-cols-[40px_minmax(0,1fr)_auto] grid-rows-[auto_auto_auto] items-center gap-x-[10px] gap-y-[6px] rounded-lg bg-surface p-[8px] text-left hover:bg-surface-raised md:gap-x-[12px]"
              >
                <div className="row-span-3 aspect-square w-[40px] shrink-0 overflow-hidden rounded-md bg-surface-raised">
                  {entry.coverUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={entry.coverUrl} alt="" className="h-full w-full object-cover" />
                  )}
                </div>
                <div className="col-start-2 row-span-2 min-w-0">
                  <p className="flex min-w-0 items-center gap-[6px] text-[14px]">
                    {showRank && <span className="shrink-0 tabular-nums text-text-muted">#{rank}</span>}
                    <span className="truncate text-text-primary">{entry.title}</span>
                  </p>
                  <p className="truncate text-[12.5px] text-text-secondary">{entry.artist}</p>
                  <p className="text-[11px] text-text-muted">
                    Rated {ratedDateFormatter.format(new Date(entry.createdAt))}
                  </p>
                </div>
                <span className="col-start-3 row-start-1 inline-flex w-fit shrink-0 justify-self-end self-start rounded-full bg-accent px-[8px] py-[3px] text-[12.5px] font-semibold text-canvas">
                  {formatScore(entry.score)}
                </span>
                <div className="col-start-2 col-span-2 row-start-3 flex flex-wrap items-center gap-[6px] md:col-start-3 md:col-span-1 md:row-start-2 md:justify-end">
                  <OwnedFormatsBadge formats={entry.ownedFormats} />
                  {entry.wantToOwnFormat && (
                    <span className="shrink-0 rounded-full border border-border px-[9px] py-[4px] text-[11px] font-medium text-text-secondary">
                      Want to own · {physicalFormatLabel(entry.wantToOwnFormat)}
                    </span>
                  )}
                  <ListenMethodBadge listenMethod={entry.listenMethod} />
                </div>
              </button>
            </li>
          );
        })}
      </ul>

      {openRatingId && (
        <RatingModal ratingId={openRatingId} onClose={() => setOpenRatingId(null)} />
      )}
    </>
  );
}
