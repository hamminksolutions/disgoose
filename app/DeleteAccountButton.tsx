"use client";

import { useState } from "react";
import { deleteAccountAction } from "./account/actions";

export function DeleteAccountButton() {
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-red-500/50 bg-red-500/10 px-[16px] py-[10px] text-[14px] font-semibold text-red-400 hover:bg-red-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400"
      >
        Delete account
      </button>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-account-title"
      aria-describedby="delete-account-description"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-[16px]"
      onClick={() => setConfirming(false)}
    >
      <div
        className="flex w-full max-w-sm flex-col gap-[16px] rounded-xl bg-surface p-[22px]"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="delete-account-title" className="font-heading text-[18px] font-bold text-text-primary">Delete account?</h2>
        <p id="delete-account-description" className="text-[13px] text-text-secondary">
          This permanently deletes your account, ratings, and friendships. This can&apos;t be
          undone.
        </p>
        <form action={deleteAccountAction} className="flex justify-end gap-[14px]">
          <button
            type="button"
            onClick={() => setConfirming(false)}
            className="text-[13px] text-text-muted"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="min-h-[40px] rounded-md bg-red-600 px-[16px] py-[10px] text-[14px] font-semibold text-white hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400"
          >
            Yes, delete my account
          </button>
        </form>
      </div>
    </div>
  );
}
