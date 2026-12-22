import type { CommentAuthor } from "@icouldbreathe/thread-spool";
import { alice } from "../data.ts";

type Authenticated = Extract<CommentAuthor, { kind: "authenticated" }>;

/** An example drawing from DiceBear, as `fixtureAvatar` is. */
export const picture = (seed: string, backgroundColor: string) =>
  `https://api.dicebear.com/9.x/lorelei/svg?seed=${seed}&backgroundColor=${backgroundColor}`;

/** The id doubles as the handle. Email and Google give no public name, so no profile. */
export function signedIn(
  provider: string,
  id: string,
  displayName: string,
  extras: { handle?: string; profileUrl?: string; avatarUrl?: string } = {},
): Authenticated {
  const unnamed = provider === "email" || provider === "google";
  const { handle = unnamed ? undefined : id, profileUrl: url, avatarUrl } = extras;

  return {
    kind: "authenticated",
    id,
    displayName,
    ...(handle ? { profiles: [{ provider, handle, ...(url ? { url } : {}) }] } : {}),
    ...(avatarUrl ? { avatarUrl } : {}),
  };
}

export const guestNamed = (displayName: string, avatarUrl?: string): CommentAuthor => ({
  kind: "guest",
  displayName,
  ...(avatarUrl ? { avatarUrl } : {}),
});

/** The discussion owner, github alice, as every dataset names her. */
export const owner: Authenticated = alice;
