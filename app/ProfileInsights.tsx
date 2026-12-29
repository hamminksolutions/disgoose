import type { RatingStats } from "@/lib/ratings/getRatingStats";
import type { RatingInsights as RatingInsightsData } from "@/lib/ratings/getRatingInsights";
import { formatScore } from "@/lib/ratings/formatScore";

export function ProfileInsights({ stats, insights }: { stats: RatingStats; insights: RatingInsightsData }) {
  if (stats.count === 0) return null;
  const maxCount = Math.max(1, ...insights.scoreDistribution.map(({ count }) => count));

  return (
    <section
      aria-labelledby="profile-insights-title"
      className="w-full rounded-xl border border-border bg-surface p-[14px] sm:p-[18px]"
    >
      <h2 id="profile-insights-title" className="mb-[12px] font-heading text-[16px] font-bold text-text-primary">
        Rating insights
      </h2>
      <div className="grid gap-[18px] sm:grid-cols-2 sm:gap-[24px]">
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
    </section>
  );
}