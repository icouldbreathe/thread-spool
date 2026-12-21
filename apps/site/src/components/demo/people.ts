import type { CommentAuthor } from "@icouldbreathe/thread-spool";

type Account = Extract<CommentAuthor, { kind: "authenticated" }>;

// Example pictures from DiceBear (dicebear.com). People without one get the library's own
// generated initial, which also shows when a picture cannot load.
const picture = (seed: string, backgroundColor: string) =>
  `https://api.dicebear.com/9.x/lorelei/svg?seed=${seed}&backgroundColor=${backgroundColor}`;

const github = (id: string) => ({
  provider: "github",
  handle: id,
  url: `https://github.com/${id}`,
});
const gitlab = (id: string) => ({
  provider: "gitlab",
  handle: id,
  url: `https://gitlab.com/${id}`,
});

/** The author of the post, and the discussion owner. */
export const alice: Account = {
  kind: "authenticated",
  id: "alice",
  displayName: "Alice Marlowe",
  profiles: [github("alice")],
  avatarUrl: picture("Alice", "ffd5dc"),
};
/** The signed-in visitor, who has written some of the comments. */
export const priya: Account = {
  kind: "authenticated",
  id: "priyar",
  displayName: "Priya Raman",
  profiles: [github("priyar")],
  avatarUrl: picture("Priya", "b6e3f4"),
};
/** Two profiles on one account. */
export const hollis: Account = {
  kind: "authenticated",
  id: "hollis-q",
  displayName: "Hollis Quinn",
  profiles: [github("hollis-q"), gitlab("hollis.quinn")],
};
export const tomasz: Account = {
  kind: "authenticated",
  id: "tomek-b",
  displayName: "Tomasz Brandt",
  profiles: [gitlab("tomek-b")],
};
export const ingrid: Account = {
  kind: "authenticated",
  id: "ingrid-s",
  displayName: "Ingrid Solberg",
  avatarUrl: picture("Ingrid", "d1d4f9"),
};
export const sam: Account = { kind: "authenticated", id: "sam-o", displayName: "Sam Okafor" };

export const mira: CommentAuthor = { kind: "guest", displayName: "Mira" };
export const dan: CommentAuthor = { kind: "guest", displayName: "pi_dan" };
