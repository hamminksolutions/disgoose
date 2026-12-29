import Link from "next/link";
import { Avatar } from "./Avatar";
import { logoutAction } from "./logout/actions";

const TABS = [
  { key: "profile", label: "Profile", href: "/" },
  { key: "ratings", label: "All Ratings", href: "/ratings" },
  { key: "social", label: "Social", href: "/social" },
  { key: "settings", label: "Settings", href: "/settings" },
] as const;

export function TopNav({
  active,
  username,
  avatarUrl,
}: {
  active?: (typeof TABS)[number]["key"];
  username: string;
  avatarUrl: string | null;
}) {
  return (
    <nav
      aria-label="Primary navigation"
      className="flex w-full flex-wrap items-center justify-between gap-[12px] border-b border-border px-[14px] py-[12px] sm:px-[22px] sm:py-[14px] lg:px-[28px] lg:py-[16px]"
    >
      <div className="flex min-w-0 flex-wrap items-center gap-[10px] sm:gap-[22px]">
        <Link href="/" className="flex shrink-0 items-center gap-[9px]">
          <span className="relative block h-[30px] w-[30px] flex-none rounded-full bg-accent">
            <span className="absolute left-[9px] top-[4px] h-[12px] w-[12px] rounded-full bg-canvas" />
          </span>
          <span className="font-heading text-[20px] font-extrabold tracking-[-0.02em] text-text-primary">
            Disgoose
          </span>
        </Link>

        <div className="flex flex-wrap gap-[4px] sm:gap-[6px]">
          {TABS.map((tab) => (
            <Link
              key={tab.key}
              href={tab.href}
              aria-current={active === tab.key ? "page" : undefined}
              className={`rounded-full px-[10px] py-[8px] text-[13px] font-semibold sm:px-[14px] sm:py-[9px] sm:text-[14px] ${
                active === tab.key ? "bg-accent text-canvas" : "text-text-secondary"
              }`}
            >
              {tab.label}
            </Link>
          ))}
        </div>
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-[8px]">
        <Link
          href="/rate"
          aria-label="Add album"
          title="Add album"
          className="flex h-[42px] min-w-[42px] items-center justify-center gap-[8px] rounded-full bg-accent px-[12px] text-[14px] font-bold text-canvas sm:px-[18px]"
        >
          <span aria-hidden="true" className="text-[20px] font-extrabold leading-none">+</span>
          <span className="hidden sm:inline">Add album</span>
        </Link>

        <details className="group relative">
          <summary
            aria-label={`Account menu for ${username}`}
            className="flex h-[42px] cursor-pointer list-none items-center gap-[8px] rounded-full border border-border px-[5px] pr-[10px] text-[13px] font-semibold text-text-secondary hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden"
          >
            <Avatar avatarUrl={avatarUrl} username={username} size={32} />
            <span className="hidden sm:inline">{username}</span>
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              className="hidden h-[12px] w-[12px] fill-current sm:block"
            >
              <path d="m3 5.5 5 5 5-5z" />
            </svg>
          </summary>

          <div className="absolute right-0 top-[48px] z-50 flex w-[220px] flex-col gap-[4px] rounded-xl border border-border bg-surface-raised p-[10px] shadow-xl">
            <p className="truncate px-[10px] py-[6px] text-[12px] text-text-muted">{username}</p>
            <Link href="/" className="rounded-lg px-[10px] py-[9px] text-[13px] text-text-primary hover:bg-surface">
              Profile
            </Link>
            <Link href="/settings" className="rounded-lg px-[10px] py-[9px] text-[13px] text-text-primary hover:bg-surface">
              Settings
            </Link>
            <div className="my-[4px] border-t border-border" />
            <form action={logoutAction}>
              <button
                type="submit"
                className="w-full rounded-lg px-[10px] py-[9px] text-left text-[13px] text-text-secondary hover:bg-surface hover:text-text-primary"
              >
                Log out
              </button>
            </form>
          </div>
        </details>
      </div>
    </nav>
  );
}
