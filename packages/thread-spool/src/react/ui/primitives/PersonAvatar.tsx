import { useCallback, useState } from "react";
import { joinClasses } from "../utils/classNames";
import IconPerson from "./icons/IconPerson";
import styles from "./primitives.module.css";

interface Props {
  /** The signed-in person's display name, for the initial. A guest has none. */
  name?: string;
  /** Their account id, which picks the shade. Without one the shade is the plain accent. */
  accountId?: string;
  src?: string;
  /** The host's picture for a person whose own is missing or fails. */
  defaultSrc?: string | null;
  size: number;
  className?: string;
  loading?: "lazy";
}

/**
 * An avatar, for comment authors and the viewer alike: the person's picture, else
 * the host's default one, else the library's own, which is a signed-in person's
 * initial in a shade picked by their account id, or the guest mark. It fills the box
 * its owner gives it.
 */
export function PersonAvatar({
  name,
  accountId,
  src,
  defaultSrc,
  size,
  className,
  loading,
}: Props) {
  const [failed, setFailed] = useState<readonly string[]>([]);
  const picture = [src, defaultSrc].find((url): url is string =>
    Boolean(url && !failed.includes(url)),
  );
  // A server-rendered picture can fail before React listens for it. Asking again
  // repeats the error; a picture that merely has no size of its own loads.
  const recheck = useCallback(
    (image: HTMLImageElement | null) => {
      if (picture && image?.complete && image.naturalWidth === 0) image.src = picture;
    },
    [picture],
  );

  if (picture) {
    return (
      <img
        // A new element for each picture, so no earlier one's error can reach it.
        key={picture}
        ref={recheck}
        src={picture}
        width={size}
        height={size}
        loading={loading}
        decoding="async"
        alt=""
        className={joinClasses(styles.avatar, className)}
        onError={() => setFailed((urls) => [...urls, picture])}
      />
    );
  }

  const initial = name === undefined ? undefined : initialOf(name);
  return (
    <span
      className={joinClasses(styles.avatar, className, styles.avatarFallback)}
      aria-hidden="true"
      data-shade={accountId === undefined ? undefined : shadeOf(accountId)}
    >
      {initial ? <span>{initial}</span> : <IconPerson />}
    </span>
  );
}

/** The same account takes the same shade wherever it appears; the stylesheet has six. */
function shadeOf(accountId: string): number {
  const sum = Array.from(accountId).reduce(
    (total, character) => total + (character.codePointAt(0) ?? 0),
    0,
  );
  return sum % 6;
}

/** The first whole character, so one outside the basic plane is not cut in half. */
function initialOf(name: string): string {
  return Array.from(name.trim().toUpperCase())[0] ?? "?";
}
