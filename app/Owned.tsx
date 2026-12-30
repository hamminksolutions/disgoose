
import { physicalFormatLabel, type PhysicalFormat } from "@/lib/ratings/physicalFormat";

/**
 * Green pill badge marking a rating as owned — detail modal and the all-ratings list, alongside `ListenMethodBadge`.
 * Reserves its width when not owned by default, keeping the detail-modal badge aligned; list rows can opt out.
 */
export function OwnedBadge({
  owned,
  reserveSpace = true,
}: {
  owned: boolean;
  reserveSpace?: boolean;
}) {
  if (!owned && !reserveSpace) return null;

  return (
    <span
      aria-hidden={!owned}
      className={`inline-flex shrink-0 items-center gap-[6px] rounded-full border-[1.5px] border-accent-secondary bg-accent-secondary/16 px-[10px] py-[4px] text-[12px] font-bold text-accent-secondary ${
        owned ? "" : "invisible"
      }`}
    >
      Owned
    </span>
  );
}

/** Green ring overlay marking an owned grid cell — sits absolutely inside the cell's existing container. */
export function OwnedRing() {
  return (
    <span className="pointer-events-none absolute inset-0 rounded-md border-[2.5px] border-accent-secondary" />
  );
}

export function OwnedFormatsBadge({ formats }: { formats: PhysicalFormat[] }) {
  if (formats.length === 0) return null;
  return (
    <span className="inline-flex shrink-0 items-center rounded-full border-[1.5px] border-accent-secondary bg-accent-secondary/16 px-[9px] py-[4px] text-[11px] font-bold text-accent-secondary">
      Owned · {formats.map(physicalFormatLabel).join(" + ")}
    </span>
  );
}
