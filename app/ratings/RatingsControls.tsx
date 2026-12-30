"use client";

import { useRouter } from "next/navigation";
import type { SortBy } from "@/lib/ratings/getAllRatings";

export function RatingsControls({
  sortBy,
  wantToOwnOnly,
}: {
  sortBy: SortBy;
  wantToOwnOnly: boolean;
}) {
  const router = useRouter();

  function setWantToOwnOnly(checked: boolean) {
    const params = new URLSearchParams({ sortBy });
    if (checked) params.set("wantToOwn", "1");
    router.push(`/ratings?${params.toString()}`);
  }

  return (
    <div className="mb-[18px] flex flex-wrap items-end justify-between gap-[14px]">
      <fieldset>
        <legend className="mb-[6px] text-[11px] font-medium text-text-muted">Sort by</legend>
        <div className="flex gap-[6px]">
          {([
            ["newest", "Newest first"],
            ["highest_rated", "Highest rated"],
          ] as const).map(([value, label]) => {
            const selected = sortBy === value;
            return (
              <button
                key={value}
                type="button"
                aria-pressed={selected}
                onClick={() => {
                  const params = new URLSearchParams({ sortBy: value });
                  if (wantToOwnOnly) params.set("wantToOwn", "1");
                  router.push(`/ratings?${params.toString()}`);
                }}
                className={`rounded-full border px-[12px] py-[6px] text-[13px] transition-colors ${
                  selected
                    ? "border-accent bg-accent text-canvas"
                    : "border-border text-text-secondary hover:bg-surface-raised"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </fieldset>

      <label className="flex min-h-[38px] cursor-pointer items-center gap-[8px] rounded-lg border border-border bg-surface px-[11px] py-[7px] text-[13px] text-text-secondary hover:bg-surface-raised">
        <input
          type="checkbox"
          checked={wantToOwnOnly}
          onChange={(event) => setWantToOwnOnly(event.currentTarget.checked)}
          className="h-[15px] w-[15px] accent-accent"
        />
        <span>Want to own</span>
      </label>
    </div>
  );
}
