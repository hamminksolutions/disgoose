"use client";

import { useState } from "react";
import { logoutAction } from "./logout/actions";

export function LogoutConfirmButton() {
  const [confirming, setConfirming] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="w-full rounded-lg px-[10px] py-[9px] text-left text-[13px] text-text-secondary hover:bg-surface hover:text-text-primary"
      >
        Log out
      </button>

      {confirming && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="logout-confirm-title"
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-[16px]"
          onClick={() => setConfirming(false)}
        >
          <div
            className="flex w-full max-w-sm flex-col gap-[16px] rounded-xl bg-surface p-[22px]"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="logout-confirm-title" className="font-heading text-[18px] font-bold text-text-primary">
              Are you sure you want to log out?
            </h2>
            <div className="flex justify-end gap-[10px]">
              <button
                type="button"
                onClick={() => setConfirming(false)}
                className="min-h-[40px] rounded-md border border-border px-[14px] py-[9px] text-[13px] font-semibold text-text-secondary hover:bg-surface-raised"
              >
                No, stay logged in
              </button>
              <form action={logoutAction}>
                <button
                  type="submit"
                  className="min-h-[40px] rounded-md bg-accent px-[14px] py-[9px] text-[13px] font-semibold text-canvas hover:opacity-90"
                >
                  Yes, log out
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
