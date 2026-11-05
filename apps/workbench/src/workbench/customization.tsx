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
