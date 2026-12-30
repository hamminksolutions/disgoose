"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import type { PendingRequest } from "@/lib/friendships/getPendingRequests";
import { Avatar } from "./Avatar";
import { LogoutConfirmButton } from "./LogoutConfirmButton";
import { useEscapeToClose } from "./useEscapeToClose";

function BellIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px] fill-none stroke-current" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
      <path d="M10 21h4" />
    </svg>
  );
}

function RequestPanel({
  requests,
  onChange,
  onAccepted,
  onClose,
}: {
  requests: PendingRequest[];
  onChange: (requests: PendingRequest[]) => void;
  onAccepted: () => void;
  onClose: () => void;
}) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEscapeToClose(onClose);

  async function respond(id: string, action: "accept" | "decline") {
    setBusyId(id);
    setError(null);
    try {
      const response = await fetch(
        action === "accept" ? `/api/friend-requests/${id}/accept` : `/api/friend-requests/${id}`,
        { method: action === "accept" ? "POST" : "DELETE" }
      );
      if (!response.ok) throw new Error("Request failed");
      onChange(requests.filter((request) => request.id !== id));
      if (action === "accept") onAccepted();
    } catch {
      setError("Could not update this request. Please try again.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div
      id="friend-requests-panel"
      aria-label="Friend requests"
      className="absolute right-0 top-[48px] z-[55] flex w-[320px] max-w-[calc(100vw-28px)] flex-col gap-[10px] overflow-hidden rounded-xl border border-border bg-surface-raised p-[14px] shadow-xl"
    >
      <div className="flex items-center justify-between gap-[10px]">
        <p className="text-[13px] font-semibold text-text-secondary">Friend requests</p>
        <button type="button" onClick={onClose} aria-label="Close friend requests" className="rounded-md px-[6px] text-[18px] leading-none text-text-muted hover:text-text-primary">×</button>
      </div>
      {requests.length === 0 ? (
        <p className="text-[13px] text-text-muted">No pending requests.</p>
      ) : (
        <>
          <ul className="flex max-h-[min(60vh,420px)] flex-col gap-[8px] overflow-y-auto">
            {requests.map((request) => (
              <li key={request.id} className="flex min-w-0 items-center gap-[8px] rounded-lg bg-surface px-[9px] py-[8px]">
                <Avatar avatarUrl={null} username={request.requesterUsername} size={34} fallback="person" />
                <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-text-primary">{request.requesterUsername}</span>
                <button
                  type="button"
                  disabled={busyId !== null}
                  onClick={() => respond(request.id, "decline")}
                  className="min-h-[34px] shrink-0 rounded-md border border-border px-[8px] text-[11px] font-semibold text-text-secondary disabled:opacity-60"
                >
                  Decline
                </button>
                <button
                  type="button"
                  disabled={busyId !== null}
                  onClick={() => respond(request.id, "accept")}
                  className="min-h-[34px] shrink-0 rounded-md bg-accent px-[9px] text-[11px] font-semibold text-canvas disabled:opacity-60"
                >
                  Accept
                </button>
              </li>
            ))}
          </ul>
          {error && <p role="alert" className="text-[12px] text-red-400">{error}</p>}
        </>
      )}
    </div>
  );
}

export function HeaderActions({
  username,
  avatarUrl,
  initialRequests,
  className = "",
}: {
  username: string;
  avatarUrl: string | null;
  initialRequests: PendingRequest[];
  className?: string;
}) {
  const router = useRouter();
  const [requests, setRequests] = useState(initialRequests);
  const [requestsOpen, setRequestsOpen] = useState(false);
  const accountDetailsRef = useRef<HTMLDetailsElement>(null);
  const count = requests.length;
  const countLabel = count > 9 ? "9+" : String(count);

  function openRequests() {
    accountDetailsRef.current?.removeAttribute("open");
    setRequestsOpen(true);
  }

  return (
    <div className={`relative flex shrink-0 items-center gap-[8px] ${className}`}>
      <Link
        href="/rate"
        aria-label="Add album"
        title="Add album"
        className="flex h-[42px] min-w-[42px] shrink-0 items-center justify-center gap-[8px] rounded-full bg-accent px-[12px] text-[14px] font-bold text-canvas sm:px-[18px]"
      >
        <span aria-hidden="true" className="text-[20px] font-extrabold leading-none">+</span>
        <span className="hidden sm:inline">Add album</span>
      </Link>

      <button
        type="button"
        aria-label={count ? `Friend requests, ${count} pending` : "Friend requests"}
        aria-expanded={requestsOpen}
        aria-controls="friend-requests-panel"
        onClick={() => setRequestsOpen((open) => !open)}
        className="relative flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full border border-border bg-surface text-text-secondary hover:border-border-strong hover:text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <BellIcon />
        {count > 0 && <span aria-hidden="true" className="absolute -right-[4px] -top-[4px] flex h-[19px] min-w-[19px] items-center justify-center rounded-full bg-accent px-[4px] text-[10px] font-bold text-canvas">{countLabel}</span>}
      </button>

      <details ref={accountDetailsRef} className="group relative shrink-0">
        <summary
          aria-label={`Account menu for ${username}${count ? `, ${count} pending friend requests` : ""}`}
          className="relative flex h-[42px] cursor-pointer list-none items-center gap-[8px] rounded-full border border-border px-[5px] pr-[10px] text-[13px] font-semibold text-text-secondary hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden"
        >
          <span className="relative block h-[32px] w-[32px] shrink-0">
            <Avatar avatarUrl={avatarUrl} username={username} size={32} />
            {count > 0 && <span aria-hidden="true" className="absolute -right-[4px] -top-[4px] flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-accent px-[3px] text-[9px] font-bold text-canvas">{countLabel}</span>}
          </span>
          <span className="hidden lg:inline">{username}</span>
          <svg aria-hidden="true" viewBox="0 0 16 16" className="hidden h-[12px] w-[12px] fill-current lg:block"><path d="m3 5.5 5 5 5-5z" /></svg>
        </summary>
        <div className="absolute right-0 top-[48px] z-50 flex w-[240px] flex-col gap-[4px] rounded-xl border border-border bg-surface-raised p-[10px] shadow-xl">
          <p className="truncate px-[10px] py-[6px] text-[12px] text-text-muted">{username}</p>
          <button
            type="button"
            onClick={openRequests}
            className="flex min-h-[38px] w-full items-center gap-[9px] rounded-lg px-[10px] py-[9px] text-left text-[13px] text-text-primary hover:bg-surface focus-visible:outline-2 focus-visible:outline-accent"
          >
            <BellIcon />
            <span className="flex-1">Friend requests</span>
            {count > 0 && <span className="rounded-full bg-accent px-[7px] py-[2px] text-[10px] font-bold text-canvas">{countLabel}</span>}
          </button>
          <Link href="/settings" className="rounded-lg px-[10px] py-[9px] text-[13px] text-text-primary hover:bg-surface">Settings</Link>
          <div className="my-[4px] border-t border-border" />
          <LogoutConfirmButton />
        </div>
      </details>

      {requestsOpen && <RequestPanel requests={requests} onChange={setRequests} onAccepted={() => router.refresh()} onClose={() => setRequestsOpen(false)} />}
    </div>
  );
}
