function initials(username: string) {
  return username.slice(0, 2).toUpperCase();
}

/** Circle avatar image, matching the prototype's `<image-slot id="avatar" shape="circle">`; falls back to initials when there's no `avatarUrl` yet. */
export function Avatar({
  avatarUrl,
  username,
  size = 44,
  fallback = "initials",
}: {
  avatarUrl: string | null;
  username: string;
  size?: number;
  fallback?: "initials" | "person";
}) {
  return (
    <div
      className="flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-raised text-text-secondary"
      style={{ width: size, height: size }}
    >
      {avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={avatarUrl}
          alt={`${username}'s avatar`}
          className="h-full w-full object-cover"
        />
      ) : fallback === "person" ? (
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[55%] w-[55%] fill-current">
          <path d="M12 12a4.25 4.25 0 1 0 0-8.5A4.25 4.25 0 0 0 12 12Zm0 2c-4.2 0-7.5 2.45-7.5 5.2 0 .72.58 1.3 1.3 1.3h12.4c.72 0 1.3-.58 1.3-1.3 0-2.75-3.3-5.2-7.5-5.2Z" />
        </svg>
      ) : (
        <span
          className={`font-heading font-bold ${size >= 64 ? "text-[22px]" : "text-[14px]"}`}
        >
          {initials(username)}
        </span>
      )}
    </div>
  );
}
