import type { CommentAuthor } from "@icouldbreathe/thread-spool";
import { alice } from "../data.ts";

type Authenticated = Extract<CommentAuthor, { type: "authenticated" }>;

/** An example drawing from DiceBear, as `fixtureAvatar` is. */
export const picture = (seed: string, backgroundColor: string) =>
  `https://api.dicebear.com/9.x/lorelei/svg?seed=${seed}&backgroundColor=${backgroundColor}`;

/** The id doubles as the provider handle, except that an email sign-in has none. */
export function signedIn(
  provider: string,
  id: string,
  displayName: string,
  extras: { handle?: string; profileUrl?: string; avatarUrl?: string } = {},
): Authenticated {
  const { handle = provider === "email" ? undefined : id, profileUrl, avatarUrl } = extras;
  return {
    type: "authenticated",
    id,
    displayName,
    signIn: { provider, ...(handle ? { handle } : {}), ...(profileUrl ? { profileUrl } : {}) },
    ...(avatarUrl ? { avatarUrl } : {}),
  };
}

export const guestNamed = (displayName: string, avatarUrl?: string): CommentAuthor => ({
  type: "guest",
  displayName,
  ...(avatarUrl ? { avatarUrl } : {}),
});

/** The discussion owner, github alice, as every dataset names her. */
export const owner: Authenticated = alice;
