import Link from "next/link";
import type { PendingRequest } from "@/lib/friendships/getPendingRequests";
import { HeaderActions } from "./HeaderActions";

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
  pendingRequests,
}: {
  active?: (typeof TABS)[number]["key"];
  username: string;
  avatarUrl: string | null;
  pendingRequests: PendingRequest[];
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

  return (
    <nav
      aria-label="Primary navigation"
      className="grid w-full grid-cols-[minmax(0,1fr)_auto] gap-x-[10px] gap-y-[8px] border-b border-border pl-[max(14px,env(safe-area-inset-left))] pr-[max(14px,env(safe-area-inset-right))] pt-[max(44px,env(safe-area-inset-top))] pb-[10px] sm:pl-[max(22px,env(safe-area-inset-left))] sm:pr-[max(22px,env(safe-area-inset-right))] sm:pt-[max(44px,env(safe-area-inset-top))] sm:pb-[12px] lg:flex lg:items-center lg:justify-between lg:gap-[12px] lg:px-[28px] lg:py-[16px]"
    >
      <Link href="/" className="col-start-1 row-start-1 flex min-w-0 shrink-0 items-center gap-[9px] lg:order-0">
        <span className="relative block h-[30px] w-[30px] flex-none rounded-full bg-accent">
          <span className="absolute left-[9px] top-[4px] h-[12px] w-[12px] rounded-full bg-canvas" />
        </span>
        <span className="truncate font-heading text-[20px] font-extrabold tracking-[-0.02em] text-text-primary">Disgoose</span>
      </Link>

      <HeaderActions
        className="col-start-2 row-start-1 lg:order-2"
        username={username}
        avatarUrl={avatarUrl}
        initialRequests={pendingRequests}
      />

      <div className="-mx-[14px] col-span-2 row-start-2 flex w-[calc(100%+28px)] min-w-0 gap-[4px] overflow-x-auto px-[14px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:-mx-[22px] sm:w-[calc(100%+44px)] sm:px-[22px] lg:order-1 lg:mx-0 lg:w-auto lg:flex-1 lg:overflow-visible lg:px-0">
        {tabs}
      </div>
    </nav>
  );
}
