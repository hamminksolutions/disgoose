"use client";

import Link from "next/link";
import { useState } from "react";
import type { WantToListenEntry } from "@/lib/wantToListen/getWantToListen";

export function WantToListenList({ initialItems }: { initialItems: WantToListenEntry[] }) {
  const [items, setItems] = useState(initialItems);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function remove(item: WantToListenEntry) {
    setRemovingId(item.id);
    setError(null);
    try {
      const response = await fetch("/api/want-to-listen", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mbReleaseGroupId: item.mbReleaseGroupId }),
      });
      if (!response.ok) throw new Error("Could not remove album. Please try again.");
      setItems((current) => current.filter(({ id }) => id !== item.id));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not remove album.");
    } finally {
      setRemovingId(null);
    }
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-[8px] rounded-xl border border-dashed border-border bg-surface px-[18px] py-[30px] text-center">
        <p className="font-heading text-[16px] font-semibold text-text-primary">Your list is empty</p>
        <p className="max-w-sm text-[13px] text-text-muted">Add albums from search results and keep track of what you want to listen to next.</p>
        <Link href="/rate" className="mt-[6px] rounded-full bg-accent px-[18px] py-[9px] text-[13px] font-semibold text-canvas">
          Find an album
        </Link>
      </div>
    );
  }

  return (
    <>
      {error && <p className="mb-[8px] text-[13px] text-accent" role="alert">{error}</p>}
      <ul className="flex flex-col gap-[6px]">
        {items.map((item) => (
          <li key={item.id} className="flex items-center gap-[10px] rounded-lg bg-surface p-[8px] sm:gap-[12px] sm:p-[10px]">
            <div className="aspect-square w-[44px] shrink-0 overflow-hidden rounded-md bg-surface-raised">
              {item.coverUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.coverUrl} alt="" loading="lazy" className="h-full w-full object-cover" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[14px] text-text-primary">{item.title}</p>
              <p className="truncate text-[12.5px] text-text-secondary">{item.artist}</p>
            </div>
            <div className="flex shrink-0 items-center gap-[6px]">
              <Link
                href={`/rate?album=${encodeURIComponent(item.mbReleaseGroupId)}`}
                className="rounded-full bg-accent px-[11px] py-[7px] text-[12px] font-semibold text-canvas"
              >
                Rate
              </Link>
              <button
                type="button"
                onClick={() => void remove(item)}
                disabled={removingId === item.id}
                aria-label={`Remove ${item.title} by ${item.artist} from your list`}
                className="rounded-full border border-border px-[10px] py-[7px] text-[12px] text-text-secondary disabled:opacity-60"
              >
                {removingId === item.id ? "Removing…" : "Remove"}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}