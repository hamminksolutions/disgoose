"use client";

import Link from "next/link";
import { useState } from "react";
import type { Friend } from "@/lib/friendships/getFriends";
import { Avatar } from "./Avatar";

export function FriendsList({ initialFriends }: { initialFriends: Friend[] }) {
  const [friends, setFriends] = useState(initialFriends);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmingFriend, setConfirmingFriend] = useState<Friend | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function unfriend(friendshipId: string) {
    setBusyId(friendshipId);
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/friend-requests/${friendshipId}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Request failed");
      setFriends((prev) => prev.filter((f) => f.friendshipId !== friendshipId));
      setConfirmingFriend(null);
    } catch {
      setErrorMessage("Could not remove this friend. Please try again.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="flex w-full max-w-2xl flex-col gap-[8px]">
      <p className="text-[13px] font-semibold text-text-secondary">Friends ({friends.length})</p>
      {errorMessage && <p role="alert" className="text-[13px] text-red-400">{errorMessage}</p>}
      {friends.length === 0 ? (
        <p className="text-[13px] text-text-muted">No friends yet — add one above.</p>
      ) : (
        <ul className="flex flex-col gap-[8px]">
          {friends.map((f) => (
            <li
              key={f.friendshipId}
              className="flex items-center justify-between gap-[12px] rounded-xl border border-border bg-surface px-[12px] py-[10px] sm:px-[14px] sm:py-[12px]"
            >
              <Link
                href={`/profile/${f.username}`}
                className="flex min-w-0 flex-1 items-center gap-[12px] rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <Avatar avatarUrl={f.avatarUrl} username={f.username} size={48} fallback="person" />
                <span className="truncate text-[15px] font-semibold text-text-primary">{f.username}</span>
              </Link>
              <button
                type="button"
                disabled={busyId === f.friendshipId}
                onClick={() => setConfirmingFriend(f)}
                className="min-h-[40px] shrink-0 rounded-lg border border-border px-[12px] py-[8px] text-[13px] font-semibold text-text-secondary hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-60"
              >
                Unfriend
              </button>
            </li>
          ))}
        </ul>
      )}

      {confirmingFriend && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="unfriend-confirm-title"
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-[16px]"
          onClick={() => setConfirmingFriend(null)}
        >
          <div
            className="flex w-full max-w-sm flex-col gap-[16px] rounded-xl bg-surface p-[22px]"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="unfriend-confirm-title" className="font-heading text-[18px] font-bold text-text-primary">
              Are you sure you want to unfriend {confirmingFriend.username}?
            </h2>
            <div className="flex justify-end gap-[10px]">
              <button
                type="button"
                onClick={() => setConfirmingFriend(null)}
                className="min-h-[40px] rounded-md border border-border px-[14px] py-[9px] text-[13px] font-semibold text-text-secondary hover:bg-surface-raised"
              >
                No, keep friend
              </button>
              <button
                type="button"
                disabled={busyId === confirmingFriend.friendshipId}
                onClick={() => unfriend(confirmingFriend.friendshipId)}
                className="min-h-[40px] rounded-md bg-accent px-[14px] py-[9px] text-[13px] font-semibold text-canvas hover:opacity-90 disabled:opacity-60"
              >
                Yes, unfriend
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
