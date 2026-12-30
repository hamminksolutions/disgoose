import Link from "next/link";
import { Avatar } from "./Avatar";
import { LogoutConfirmButton } from "./LogoutConfirmButton";

const TABS = [
  { key: "profile", label: "Profile", href: "/" },
  { key: "ratings", label: "All Ratings", href: "/ratings" },
  { key: "want-to-listen", label: "Want to listen", href: "/want-to-listen" },
  { key: "social", label: "Social", href: "/social" },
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
  const tabs = TABS.map((tab) => (
    <Link
      key={tab.key}
      href={tab.href}
      aria-current={active === tab.key ? "page" : undefined}
      className={`shrink-0 rounded-full px-[10px] py-[8px] text-[13px] font-semibold sm:px-[14px] sm:py-[9px] sm:text-[14px] ${
        active === tab.key ? "bg-accent text-canvas" : "text-text-secondary"
      }`}
    >
      {tab.label}
    </Link>
  ));

  const addAlbum = (
    <Link
      href="/rate"
      aria-label="Add album"
      title="Add album"
      className="flex h-[42px] min-w-[42px] shrink-0 items-center justify-center gap-[8px] rounded-full bg-accent px-[12px] text-[14px] font-bold text-canvas sm:px-[18px]"
    >
      <span aria-hidden="true" className="text-[20px] font-extrabold leading-none">+</span>
      <span className="hidden sm:inline">Add album</span>
    </Link>
  );

  const accountMenu = (
    <details className="group relative shrink-0">
      <summary
        aria-label={`Account menu for ${username}`}
        className="flex h-[42px] cursor-pointer list-none items-center gap-[8px] rounded-full border border-border px-[5px] pr-[10px] text-[13px] font-semibold text-text-secondary hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden"
      >
        <Avatar avatarUrl={avatarUrl} username={username} size={32} />
        <span className="hidden lg:inline">{username}</span>
        <svg aria-hidden="true" viewBox="0 0 16 16" className="hidden h-[12px] w-[12px] fill-current lg:block">
          <path d="m3 5.5 5 5 5-5z" />
        </svg>
      </summary>
      <div className="absolute right-0 top-[48px] z-50 flex w-[220px] flex-col gap-[4px] rounded-xl border border-border bg-surface-raised p-[10px] shadow-xl">
        <p className="truncate px-[10px] py-[6px] text-[12px] text-text-muted">{username}</p>
        <Link href="/settings" className="rounded-lg px-[10px] py-[9px] text-[13px] text-text-primary hover:bg-surface">
          Settings
        </Link>
        <div className="my-[4px] border-t border-border" />
        <LogoutConfirmButton />
      </div>
    </details>
  );

  return (
    <nav
      aria-label="Primary navigation"
      className="flex w-full flex-col gap-[8px] border-b border-border pl-[max(14px,env(safe-area-inset-left))] pr-[max(14px,env(safe-area-inset-right))] pt-[max(10px,env(safe-area-inset-top))] pb-[10px] sm:pl-[max(22px,env(safe-area-inset-left))] sm:pr-[max(22px,env(safe-area-inset-right))] sm:pt-[max(12px,env(safe-area-inset-top))] sm:pb-[12px] lg:flex-row lg:items-center lg:justify-between lg:gap-[12px] lg:px-[28px] lg:py-[16px]"
    >
      <div className="flex w-full min-w-0 items-center justify-between gap-[10px] lg:hidden">
        <Link href="/" className="flex shrink-0 items-center gap-[9px]">
          <span className="relative block h-[30px] w-[30px] flex-none rounded-full bg-accent">
            <span className="absolute left-[9px] top-[4px] h-[12px] w-[12px] rounded-full bg-canvas" />
          </span>
          <span className="font-heading text-[20px] font-extrabold tracking-[-0.02em] text-text-primary">
            Disgoose
          </span>
        </Link>
        <div className="flex shrink-0 items-center gap-[8px]">
          {addAlbum}
          {accountMenu}
        </div>
      </div>

      <div className="-mx-[14px] flex w-full min-w-0 gap-[4px] overflow-x-auto px-[14px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:-mx-[22px] sm:px-[22px] lg:hidden">
        {tabs}
      </div>

      <div className="hidden min-w-0 items-center gap-[10px] lg:flex lg:gap-[22px]">
        <Link href="/" className="flex shrink-0 items-center gap-[9px]">
          <span className="relative block h-[30px] w-[30px] flex-none rounded-full bg-accent">
            <span className="absolute left-[9px] top-[4px] h-[12px] w-[12px] rounded-full bg-canvas" />
          </span>
          <span className="font-heading text-[20px] font-extrabold tracking-[-0.02em] text-text-primary">Disgoose</span>
        </Link>
        <div className="flex min-w-0 items-center gap-[4px] lg:gap-[6px]">{tabs}</div>
      </div>

      <div className="hidden shrink-0 items-center gap-[8px] lg:flex">
        {addAlbum}
        {accountMenu}
      </div>
    </nav>
  );
}
