"use client";

import { useState } from "react";
import type { Friend } from "@/lib/friendships/getFriends";
import type { RatingActivityEvent } from "@/lib/social/getActivityFeed";
import { physicalFormatLabel } from "@/lib/ratings/physicalFormat";
import { ListenMethodBadge } from "../ListenMethod";
import { Avatar } from "../Avatar";
import { AddFriendForm } from "../AddFriendForm";
import { FriendsList } from "../FriendsList";
import { PublicRatingModal } from "../PublicRatingModal";

function exactDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function relativeTime(value: string) {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(days / 365)}y ago`;
}

function score(value: number | null) {
  return value === null ? "" : (value / 10).toFixed(1);
}

function formatName(value: string) {
  return physicalFormatLabel(value as "vinyl" | "cd" | "other");
}

function eventText(event: RatingActivityEvent) {
  if (event.eventType === "rating_removed") return "removed a rating";
  if (event.eventType === "rating_added") return "rated an album";
  if (event.eventType === "ownership_changed") return "updated their physical collection";
  return "updated a rating";
}

function ActivityItem({ event, onOpen }: { event: RatingActivityEvent; onOpen: (id: string) => void }) {
  const review = event.reviewText?.trim() ?? "";
  const reviewPreview = review.length > 200 ? `${review.slice(0, 200).trimEnd()}…` : review;
  const canOpenRating = event.ratingId !== null && event.eventType !== "rating_removed";
  const [showExactTime, setShowExactTime] = useState(false);

  return (
    <article className="rounded-xl border border-border bg-surface p-[12px] sm:p-[16px]">
      <header className="flex min-w-0 items-center gap-[10px]">
        <Avatar avatarUrl={event.avatarUrl} username={event.username} size={38} />
        <div className="min-w-0 flex-1 text-[13px] text-text-secondary">
          <a href={`/profile/${encodeURIComponent(event.username)}`} className="font-semibold text-text-primary hover:text-accent">
            {event.username}
          </a>{" "}{eventText(event)}
        </div>
        <button
          type="button"
          onClick={() => setShowExactTime((visible) => !visible)}
          aria-label={showExactTime ? `Hide exact time, ${exactDate(event.occurredAt)}` : `Show exact time for ${relativeTime(event.occurredAt)}`}
          className="shrink-0 rounded px-[3px] text-[11px] text-text-muted hover:text-text-secondary focus-visible:outline-2 focus-visible:outline-accent"
        >
          {showExactTime ? exactDate(event.occurredAt) : relativeTime(event.occurredAt)}
        </button>
      </header>

      <button
        type="button"
        disabled={!canOpenRating}
        onClick={() => event.ratingId && onOpen(event.ratingId)}
        className={`mt-[12px] flex w-full min-w-0 items-center gap-[12px] rounded-lg text-left ${canOpenRating ? "hover:bg-surface-raised" : "cursor-default"}`}
      >
        <div className="h-[54px] w-[54px] shrink-0 overflow-hidden rounded-md bg-surface-raised">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {event.albumCoverUrl && <img src={event.albumCoverUrl} alt="" className="h-full w-full object-cover" />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-semibold text-text-primary">{event.albumTitle}</p>
          <p className="truncate text-[12px] text-text-secondary">{event.albumArtist}</p>
        </div>
        {event.newScore !== null && event.eventType !== "rating_removed" && (
          <span className="shrink-0 rounded-full bg-accent px-[9px] py-[4px] text-[13px] font-bold text-canvas">{score(event.newScore)}</span>
        )}
      </button>

      {(event.eventType === "rating_added" || event.eventType === "rating_updated") && (
        <div className="mt-[10px] flex flex-wrap items-center gap-[7px]">
          <ListenMethodBadge listenMethod={event.listenMethod} />
          {event.eventType === "rating_added" && event.rankSnapshot !== null && (
            <span className="rounded-full border border-border px-[8px] py-[3px] text-[11px] text-text-secondary">#{event.rankSnapshot} highest rated</span>
          )}
          {event.eventType === "rating_added" && event.artistRatingNumber !== null && (
            <span className="rounded-full border border-border px-[8px] py-[3px] text-[11px] text-text-secondary">#{event.artistRatingNumber} by this artist</span>
          )}
          {event.eventType === "rating_updated" && event.revisionNumber !== null && (
            <span className="rounded-full border border-border px-[8px] py-[3px] text-[11px] text-text-secondary">Revision {event.revisionNumber}</span>
          )}
          {event.scoreChanged && event.oldScore !== null && event.newScore !== null && (
            <span className="rounded-full border border-border px-[8px] py-[3px] text-[11px] text-text-secondary">
              {score(event.oldScore)} → {score(event.newScore)} ({event.newScore > event.oldScore ? "+" : ""}{((event.newScore - event.oldScore) / 10).toFixed(1)})
            </span>
          )}
          {event.eventType === "rating_updated" && event.rankSnapshot !== null && (
            <span className="rounded-full border border-border px-[8px] py-[3px] text-[11px] text-text-secondary">Now #{event.rankSnapshot}</span>
          )}
        </div>
      )}

      {(event.ownedAdded.length > 0 || event.ownedRemoved.length > 0) && (
        <p className="mt-[9px] text-[12px] text-text-secondary">
          {event.ownedAdded.length > 0 && <>Added to owned: {event.ownedAdded.map(formatName).join(" + ")}</>}
          {event.ownedAdded.length > 0 && event.ownedRemoved.length > 0 && " · "}
          {event.ownedRemoved.length > 0 && <>Removed from owned: {event.ownedRemoved.map(formatName).join(" + ")}</>}
        </p>
      )}

      {review && (event.eventType === "rating_added" || event.eventType === "rating_updated") && (
        <div className="mt-[10px] border-l-2 border-border pl-[10px] text-[12.5px] leading-relaxed text-text-secondary">
          {review.length > 200 ? (
            <div>
              <p className="whitespace-pre-wrap">{reviewPreview}</p>
              <details>
                <summary className="mt-[4px] cursor-pointer list-none font-semibold text-accent [&::-webkit-details-marker]:hidden">Read more</summary>
              <p className="mt-[6px] whitespace-pre-wrap">{review}</p>
              </details>
            </div>
          ) : <p className="whitespace-pre-wrap">{review}</p>}
        </div>
      )}
    </article>
  );
}

export function SocialPageContent({
  initialItems,
  initialHasMore,
  friends,
}: {
  initialItems: RatingActivityEvent[];
  initialHasMore: boolean;
  friends: Friend[];
}) {
  const [tab, setTab] = useState<"activity" | "friends">("activity");
  const [items, setItems] = useState(initialItems);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [openRatingId, setOpenRatingId] = useState<string | null>(null);

  async function loadMore() {
    setLoading(true);
    setError(false);
    try {
      const response = await fetch(`/api/social/feed?offset=${items.length}`);
      if (!response.ok) throw new Error("Request failed");
      const body = await response.json() as { items: RatingActivityEvent[]; hasMore: boolean };
      setItems((current) => [...current, ...body.items]);
      setHasMore(body.hasMore);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div className="flex gap-[8px] border-b border-border">
        <button type="button" onClick={() => setTab("activity")} aria-current={tab === "activity" ? "page" : undefined}
          className={`rounded-t-lg px-[12px] py-[10px] text-[13px] font-semibold ${tab === "activity" ? "border-b-2 border-accent text-text-primary" : "text-text-muted"}`}>
          Activity
        </button>
        <button type="button" onClick={() => setTab("friends")} aria-current={tab === "friends" ? "page" : undefined}
          className={`rounded-t-lg px-[12px] py-[10px] text-[13px] font-semibold ${tab === "friends" ? "border-b-2 border-accent text-text-primary" : "text-text-muted"}`}>
          Friends ({friends.length})
        </button>
      </div>

      {tab === "activity" ? (
        <section aria-label="Friends activity" className="flex flex-col gap-[10px]">
          {items.length === 0 ? (
            <div className="rounded-xl border border-border bg-surface px-[16px] py-[20px] text-center">
              <p className="text-[14px] font-semibold text-text-primary">No friend activity yet</p>
              <p className="mt-[4px] text-[12.5px] text-text-muted">New ratings and collection updates from your friends will show up here.</p>
              {friends.length === 0 && <button type="button" onClick={() => setTab("friends")} className="mt-[12px] text-[13px] font-semibold text-accent">Find friends</button>}
            </div>
          ) : items.map((event) => <ActivityItem key={event.id} event={event} onOpen={setOpenRatingId} />)}
          {error && <p role="alert" className="text-center text-[13px] text-red-400">Could not load more activity. Try again.</p>}
          {hasMore && <button type="button" onClick={loadMore} disabled={loading} className="self-center rounded-lg border border-border px-[16px] py-[9px] text-[13px] font-semibold text-text-secondary hover:bg-surface-raised disabled:opacity-60">{loading ? "Loading…" : "Load more"}</button>}
        </section>
      ) : (
        <section className="flex flex-col gap-[16px]">
          <AddFriendForm />
          {friends.length === 0 ? <p className="text-[13px] text-text-muted">No friends yet — add one above.</p> : <FriendsList initialFriends={friends} />}
        </section>
      )}

      {openRatingId && <PublicRatingModal ratingId={openRatingId} onClose={() => setOpenRatingId(null)} />}
    </>
  );
}
