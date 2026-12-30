import type { RatingStats } from "@/lib/ratings/getRatingStats";
import type { RatingInsights as RatingInsightsData } from "@/lib/ratings/getRatingInsights";
import { formatScore } from "@/lib/ratings/formatScore";

export function ProfileInsights({ stats, insights }: { stats: RatingStats; insights: RatingInsightsData }) {
  if (stats.count === 0) return null;
  const maxCount = Math.max(1, ...insights.scoreDistribution.map(({ count }) => count));

  return (
    <details className="group w-full rounded-xl border border-border bg-surface">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-[12px] rounded-xl px-[14px] py-[12px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden sm:px-[18px]">
        <span className="min-w-0">
          <span className="block font-heading text-[14px] font-bold text-text-primary">Rating insights</span>
          <span className="mt-[2px] block text-[11px] text-text-muted">Score distribution and top artists</span>
        </span>
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          className="h-[14px] w-[14px] shrink-0 fill-text-muted transition-transform group-open:rotate-180"
        >
          <path d="m3 5.5 5 5 5-5z" />
        </svg>
      </summary>
      <div className="grid gap-[18px] border-t border-border px-[14px] py-[14px] sm:grid-cols-2 sm:gap-[24px] sm:px-[18px]">
        <div>
          <h3 className="mb-[8px] text-[12px] font-semibold text-text-secondary">Rating distribution</h3>
          <ol className="flex h-[76px] items-end gap-[5px]">
            {insights.scoreDistribution.map(({ label, count }, index) => (
              <li
                key={label}
                aria-label={`${label}: ${count} ${count === 1 ? "album" : "albums"}`}
                className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-[4px] text-[10px] text-text-muted"
              >
                <span className="tabular-nums">{count}</span>
                <span
                  className="w-full max-w-[18px] rounded-t-sm bg-accent"
                  style={{ height: `${Math.max(3, (count / maxCount) * 46)}px` }}
                />
                <span>{index + 1}</span>
              </li>
            ))}
          </ol>
          <p className="mt-[4px] text-[10px] text-text-muted">Whole-number bands (1.0–1.9 through 10.0)</p>
        </div>

        <div>
          <h3 className="mb-[8px] text-[12px] font-semibold text-text-secondary">Top artists</h3>
          {insights.topArtists.length === 0 ? (
            <p className="text-[12px] text-text-muted">Rate albums to see your top artists.</p>
          ) : (
            <ol className="flex flex-col gap-[7px]">
              {insights.topArtists.map(({ artist, count, avgScore }) => (
                <li key={artist} className="flex items-center justify-between gap-[10px] text-[12px]">
                  <span className="min-w-0 truncate text-text-primary">{artist}</span>
                  <span className="shrink-0 text-text-muted">
                    {count} {count === 1 ? "album" : "albums"} · {formatScore(avgScore)} avg
                  </span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </details>
  );
}
