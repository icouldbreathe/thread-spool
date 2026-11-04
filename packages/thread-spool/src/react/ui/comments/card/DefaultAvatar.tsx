import styles from "./card.module.css";
import { joinClasses } from "../../utils/classNames";
import IconIncognito from "../../primitives/icons/IconIncognito";
import type { AvatarProps } from "../../types";

export function DefaultAvatar({ author, size, className }: AvatarProps) {
  const avatarUrl = author.type === "authenticated" ? author.avatarUrl : undefined;
  return avatarUrl ? (
    <img
      src={avatarUrl}
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      alt="avatar"
      className={className}
    />
  ) : (
    <IconIncognito
      size={size}
      className={joinClasses(className, styles.avatarFallback)}
      aria-label="Anonymous avatar"
      role="img"
    />
  );
}
