"use client";

import { useState } from "react";
import type { GridEntry } from "@/lib/ratings/getProfileGrid";
import { ListenMethodBadge } from "../ListenMethod";
import { OwnedBadge } from "../Owned";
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

export function RatingsList({ items }: { items: GridEntry[] }) {
  const [openRatingId, setOpenRatingId] = useState<string | null>(null);

  if (items.length === 0) {
    return <p className="text-[13px] text-text-muted">No ratings yet.</p>;
  }

  return (
    <>
      <ul className="flex flex-col gap-[6px]">
        {items.map((entry) => (
          <li key={entry.ratingId}>
            <button
              type="button"
              onClick={() => setOpenRatingId(entry.ratingId)}
              className="grid w-full grid-cols-[40px_minmax(0,1fr)_auto] grid-rows-[auto_auto] items-center gap-x-[10px] gap-y-[6px] rounded-lg bg-surface p-[8px] text-left hover:bg-surface-raised md:flex md:gap-[12px]"
            >
              <div className="row-span-2 aspect-square w-[40px] shrink-0 overflow-hidden rounded-md bg-surface-raised md:row-span-1">
                {entry.coverUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={entry.coverUrl} alt="" className="h-full w-full object-cover" />
                )}
              </div>
              <div className="col-start-2 row-span-2 min-w-0 md:flex-1">
                <p className="truncate text-[14px] text-text-primary">{entry.title}</p>
                <p className="truncate text-[12.5px] text-text-secondary">{entry.artist}</p>
                <p className="text-[11px] text-text-muted">
                  Rated {ratedDateFormatter.format(new Date(entry.createdAt))}
                </p>
              </div>
              <div className="col-start-3 row-span-2 flex min-w-0 flex-col items-end justify-between gap-[6px] md:contents">
                <span className="shrink-0 self-end rounded-full bg-accent px-[8px] py-[3px] text-[12.5px] font-semibold text-canvas md:order-1 md:self-auto">
                  {formatScore(entry.score)}
                </span>
                <div className="flex items-center gap-[6px] md:ml-auto md:flex-row">
                  <OwnedBadge owned={entry.owned} reserveSpace={false} />
                  <ListenMethodBadge listenMethod={entry.listenMethod} />
                </div>
              </div>
            </button>
          </li>
        ))}
      </ul>

      {openRatingId && (
        <RatingModal ratingId={openRatingId} onClose={() => setOpenRatingId(null)} />
      )}
    </>
  );
}
