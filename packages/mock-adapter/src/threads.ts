import type { Comment, CommentAuthor } from "@icouldbreathe/thread-spool";
import { renderMarkdown } from "./markdown.ts";
import type { MockDiscussion } from "./adapter.ts";

/** How long before the fixture was created, such as `"5m"`. Negative means ahead of it. */
export type Ago = `${number}${"s" | "m" | "h" | "d" | "w" | "y"}`;
const unitMs = {
  s: 1000,
  m: 60_000,
  h: 3_600_000,
  d: 86_400_000,
  w: 604_800_000,
  y: 31_536_000_000,
};

function agoMs(ago: Ago): number {
  const match = /^(-?\d+(?:\.\d+)?)([smhdwy])$/.exec(ago);
  if (!match) throw new Error(`Invalid time offset: ${ago}`);
  return Number(match[1]) * unitMs[match[2] as keyof typeof unitMs];
}

/**
 * Markdown text, which is rendered to HTML as a host would send it, or a body spelled out.
 * For the spelled-out body, `rendered` left out follows the source (HTML for Markdown, none
 * for plain text), `null` sends no rendered body, and a string is sent as the HTML.
 */
export type BodySpec =
  | string
  | { source: string; mimeType?: "text/markdown" | "text/plain"; rendered?: string | null };

interface Placement {
  ago: Ago;
  replies?: ThreadSpec[];
}
export interface LiveThread extends Placement {
  author: CommentAuthor;
  body: BodySpec;
  /** When the comment was last edited, as `ago` says when it was posted. */
  edited?: Ago;
  deleted?: false;
}
/** A comment that is gone but keeps its replies. Its author and text are never sent. */
export interface DeletedThread extends Placement {
  deleted: true;
}
export type ThreadSpec = LiveThread | DeletedThread;

/** One comment and its replies, read top down. A function only so the shape is checked. */
export const thread = (spec: ThreadSpec): ThreadSpec => spec;

export interface BuiltDataset extends MockDiscussion {
  comments: Comment[];
  /** The ids of deleted comments, which the mock adapter shows as tombstones. */
  deleted: Set<string>;
}

function bodyOf(spec: BodySpec): Comment["body"] {
  const {
    source,
    mimeType = "text/markdown",
    rendered,
  } = typeof spec === "string" ? { source: spec } : spec;
  const sourceBody: Comment["body"]["source"] = { value: source, mimeType };
  const html =
    rendered === undefined
      ? mimeType === "text/markdown"
        ? renderMarkdown(source)
        : null
      : rendered;
  return html === null
    ? { source: sourceBody }
    : { source: sourceBody, rendered: { value: html, mimeType: "text/html" } };
}

const removed: CommentAuthor = { kind: "guest", displayName: "Removed" };

/**
 * Turns a map of root threads into comments. A root's id is `<prefix>-<key>`; a reply's is its
 * parent's followed by its place among the siblings, so ids stay the same from run to run.
 * Times are relative to `now`.
 */
export function buildTree(
  prefix: string,
  roots: Readonly<Record<string, ThreadSpec>>,
  now: number,
): BuiltDataset {
  const comments: Comment[] = [];
  const deleted = new Set<string>();
  const visit = (spec: ThreadSpec, id: string, parentId: string | null) => {
    const live = spec.deleted ? null : spec;
    if (!live) deleted.add(id);
    comments.push({
      id,
      parentId,
      author: live ? live.author : removed,
      body: live ? bodyOf(live.body) : bodyOf({ source: "Removed.", mimeType: "text/plain" }),
      timestamps: {
        createdAt: new Date(now - agoMs(spec.ago)).toISOString(),
        ...(live?.edited ? { updatedAt: new Date(now - agoMs(live.edited)).toISOString() } : {}),
      },
    });
    spec.replies?.forEach((reply, index) => visit(reply, `${id}-${index + 1}`, id));
  };
  for (const [key, root] of Object.entries(roots)) visit(root, `${prefix}-${key}`, null);
  return { comments, deleted };
}
