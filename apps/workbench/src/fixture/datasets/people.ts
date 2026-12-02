import type { CommentAuthor } from "@icouldbreathe/thread-spool";
import { alice } from "../data.ts";

type Authenticated = Extract<CommentAuthor, { type: "authenticated" }>;

/** An example drawing from DiceBear, as `fixtureAvatar` is. */
export const picture = (seed: string, backgroundColor: string) =>
  `https://api.dicebear.com/9.x/lorelei/svg?seed=${seed}&backgroundColor=${backgroundColor}`;

export function signedIn(
  provider: string,
  id: string,
  displayName: string,
  extras: { profileUrl?: string; avatarUrl?: string } = {},
): Authenticated {
  const { profileUrl, avatarUrl } = extras;
  return {
    type: "authenticated",
    displayName,
    identity: { provider, id, ...(profileUrl ? { profileUrl } : {}) },
    ...(avatarUrl ? { avatarUrl } : {}),
  };
}

export const guestNamed = (displayName: string, avatarUrl?: string): CommentAuthor => ({
  type: "guest",
  displayName,
  ...(avatarUrl ? { avatarUrl } : {}),
});

/** The discussion owner, github alice, under a readable name. Hand-written datasets use her. */
export const owner: Authenticated = { ...alice, displayName: "Alice Marlowe" };
