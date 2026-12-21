import { ThreadSpoolError } from "@icouldbreathe/thread-spool";
import type { CommentNode, CommentView, ThreadSpoolAdapter } from "@icouldbreathe/thread-spool";

export interface VerificationOptions {
  rootCount?: number;
  replyCount?: number;
  nestedDepth?: number;
  delayMs?: number;
  includeRootTotal?: boolean;
  viewer?: "alice" | "guest";
}

// This dataset belongs to package verification, independently of Storybook fixtures.
export function createVerificationAdapter(options: VerificationOptions = {}) {
  const rootCount = options.rootCount ?? 24;
  const replyCount = options.replyCount ?? 45;
  const nestedDepth = options.nestedDepth ?? 5;
  const children = new Map<string, CommentNode[]>();
  let viewer = options.viewer ?? "alice";
  let failure: "create" | "getRoots" | null = null;
  let nextId = 1;

  const author = {
    kind: "authenticated",
    id: "alice",
    displayName: "Alice",
    profiles: [{ provider: "github", handle: "alice" }],
  } as const;

  function node(id: string, parentId: string | null, text: string, count = 0): CommentNode {
    return {
      kind: "comment",
      view: {
        comment: {
          id,
          parentId,
          author,
          body: { source: { value: text, mimeType: "text/plain" } },
          timestamps: { createdAt: "2026-11-01T10:00:00Z" },
        },
        directReplyCount: count,
      },
      replies: null,
    };
  }

  const roots = Array.from({ length: rootCount }, (_, i) =>
    node(`root-${i + 1}`, null, `Verification root ${i + 1}.`),
  );
  if (roots[0]?.kind === "comment") {
    roots[0].view.comment.body.rendered = {
      value: `<p>Readable <strong>strong text</strong>, <em>emphasis</em>, and <code>inline code</code>.</p><pre><code>${"long-code-line-".repeat(30)}</code></pre><p><a href="https://example.com">${"long-unbroken-link-".repeat(20)}</a></p>`,
      mimeType: "text/html",
    };

    roots[0].view.directReplyCount = replyCount;

    children.set(
      "root-1",
      Array.from({ length: replyCount }, (_, i) =>
        node(
          `reply-${i + 1}`,
          "root-1",
          `Reply ${i + 1}: open and collapsed branches align with avatars.`,
          i === 0 && nestedDepth > 0 ? 1 : 0,
        ),
      ),
    );

    if (replyCount > 0) {
      for (let i = 1; i <= nestedDepth; i++) {
        const parent = i === 1 ? "reply-1" : `nested-${i - 1}`;
        children.set(parent, [
          node(`nested-${i}`, parent, `Nested reply ${i}`, i < nestedDepth ? 1 : 0),
        ]);
      }
    }
  }

  if (roots[2] && replyCount > 0) {
    roots[2] = {
      kind: "tombstone",
      view: { tombstone: { id: "root-3", parentId: null }, directReplyCount: 1 },
      replies: null,
    };

    children.set("root-3", [node("orphan", "root-3", "A surviving reply")]);
  }

  const id = (item: CommentNode) =>
    item.kind === "comment" ? item.view.comment.id : item.view.tombstone.id;

  function slice(parentId: string, limit: number, continuation?: string) {
    const items = children.get(parentId) ?? [];
    const offset = Number(continuation ?? 0);
    const end = Math.min(offset + limit, items.length);

    return {
      items: items.slice(offset, end),
      continuation: end < items.length ? String(end) : null,
    };
  }

  function find(commentId: string): CommentView {
    const item = [roots, ...children.values()].flat().find((item) => id(item) === commentId);
    if (!item || item.kind !== "comment") throw new ThreadSpoolError("not-found");
    return item.view;
  }

  function removeLeaf(commentId: string) {
    const items = [roots, ...children.values()].find((items) =>
      items.some((item) => id(item) === commentId),
    );
    if (!items) throw new ThreadSpoolError("not-found");

    const index = items.findIndex((item) => id(item) === commentId);
    const item = items[index];
    const parentId =
      item.kind === "comment" ? item.view.comment.parentId : item.view.tombstone.parentId;

    items.splice(index, 1);

    if (parentId === null) return;

    const parent = [roots, ...children.values()].flat().find((item) => id(item) === parentId);
    if (!parent) throw new ThreadSpoolError("not-found");

    parent.view.directReplyCount--;
    if (parent.kind === "tombstone" && parent.view.directReplyCount === 0) removeLeaf(parentId);
  }

  async function run<T>(
    operation: keyof ThreadSpoolAdapter,
    signal: AbortSignal | undefined,
    work: () => T,
  ): Promise<T> {
    signal?.throwIfAborted();

    const reject = failure === operation;
    if (reject) failure = null;

    await new Promise<void>((resolve, fail) => {
      const abort = () => {
        clearTimeout(timer);
        signal?.removeEventListener("abort", abort);
        fail(signal?.reason);
      };

      const timer = setTimeout(() => {
        signal?.removeEventListener("abort", abort);
        resolve();
      }, options.delayMs ?? 40);

      signal?.addEventListener("abort", abort, { once: true });
    });

    signal?.throwIfAborted();

    if (reject) {
      if (operation === "create")
        throw new ThreadSpoolError("invalid-input", {
          userMessage: "Verification rejected this mutation. Please try again.",
        });
      throw new Error("Verification read failed");
    }

    return structuredClone(work());
  }

  const adapter: ThreadSpoolAdapter = {
    getViewer({ signal }) {
      const signedIn = viewer === "alice";
      return run("getViewer", signal, () => ({
        id: signedIn ? author.id : null,
        permissions: {
          canComment: true,
          canReply: true,
          canEditOwn: signedIn,
          canEditAny: false,
          canDeleteOwn: signedIn,
          canDeleteAny: false,
        },
      }));
    },

    getRoots(input) {
      return run("getRoots", input.signal, () => {
        const ordered = input.sortBy === "oldest" ? [...roots].reverse() : roots;
        return {
          items: ordered
            .slice((input.page - 1) * input.limit, input.page * input.limit)
            .map((item) => ({
              ...item,
              replies: input.previewLimit > 0 ? slice(id(item), input.previewLimit) : null,
            })),
          hasNextPage: input.page * input.limit < roots.length,
          ...(options.includeRootTotal === false ? {} : { totalRootCount: roots.length }),
        };
      });
    },

    getReplies(input) {
      return run("getReplies", input.signal, () =>
        slice(input.parentId, input.limit, input.continuation),
      );
    },

    create(input) {
      return run("create", input.signal, () => {
        const item = node(
          `created-${nextId++}`,
          input.draft.parentId,
          input.draft.body.source.value,
        );
        if (item.kind !== "comment") throw new Error("Expected a comment");

        if (viewer === "alice") item.view.comment.author = author;
        else if (input.draft.guestName)
          item.view.comment.author = { kind: "guest", displayName: input.draft.guestName };
        else throw new ThreadSpoolError("invalid-input");

        if (input.draft.parentId === null) roots.unshift(item);
        else {
          const parent = find(input.draft.parentId);
          parent.directReplyCount++;
          const replies = children.get(input.draft.parentId) ?? [];
          replies.push(item);
          children.set(input.draft.parentId, replies);
        }

        return { comment: structuredClone(item.view.comment) };
      });
    },

    update(input) {
      return run("update", input.signal, () => {
        const view = find(input.commentId);
        view.comment.body = { source: input.draft.body.source };
        return { comment: structuredClone(view.comment) };
      });
    },

    delete(input) {
      return run("delete", input.signal, () => {
        for (const items of [roots, ...children.values()]) {
          const index = items.findIndex((item) => id(item) === input.commentId);
          if (index < 0) continue;

          const view = find(input.commentId);
          if (view.directReplyCount > 0)
            items[index] = {
              kind: "tombstone",
              view: {
                tombstone: { id: input.commentId, parentId: view.comment.parentId },
                directReplyCount: view.directReplyCount,
              },
              replies: null,
            };
          else removeLeaf(input.commentId);

          return;
        }

        throw new ThreadSpoolError("not-found");
      });
    },
  };

  return {
    adapter,
    setViewer(next: "alice" | "guest") {
      viewer = next;
    },
    failNext(operation: "create" | "getRoots") {
      failure = operation;
    },
  };
}
