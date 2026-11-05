import type { AvatarProps } from "@icouldbreathe/thread-spool";

export function HostAvatar({ author, size, className }: AvatarProps) {
  return (
    <span
      className={[className, "consumer-avatar"].filter(Boolean).join(" ")}
      style={{ width: size, height: size }}
      role="img"
      aria-label={author.displayName + "'s custom avatar"}
    >
      {author.displayName.slice(0, 1)}
    </span>
  );
}

/** Throws during render so the discussion's error boundary can be inspected. */
export function CrashingAvatar(): never {
  throw new Error("Fixture avatar crashed while rendering the discussion.");
}
