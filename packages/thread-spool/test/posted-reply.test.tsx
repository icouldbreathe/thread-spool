import { makeViewer } from "./helpers/viewer";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ThreadSpool } from "@/index";
import type { Comment, CommentNode, ThreadSpoolAdapter } from "@/core/types";
import {
  addPostedReply,
  noPostedReplies,
  removePostedReply,
  updatePostedReply,
} from "@/react/ui/discussion/postedReplies";

const body = (value: string) => ({ source: { value, mimeType: "text/plain" } });

let clock = 0;
function stored(id: string, parentId: string | null, text: string): Comment {
  clock += 1;
  return {
    id,
    parentId,
    author: { kind: "guest", displayName: "Someone" },
    body: body(text),
    timestamps: { createdAt: new Date(Date.UTC(2026, 0, 1, 0, clock)).toISOString() },
  };
}

/** A backend in memory: one root, replies in the order written, previews as the library asks. */
function backend(seed: Comment[], signedIn = false) {
  const comments = [...seed];
  let next = 1;
  const kids = (id: string) => comments.filter((comment) => comment.parentId === id);

  const node = (comment: Comment, replies: CommentNode["replies"] = null): CommentNode => ({
    kind: "comment",
    view: { comment, directReplyCount: kids(comment.id).length },
    replies,
  });

  const adapter: ThreadSpoolAdapter = {
    getViewer: vi
      .fn()
      .mockResolvedValue(makeViewer({ id: signedIn ? "me" : null, windowSeconds: 300 })),

    getRoots: vi.fn(async ({ previewLimit }) => ({
      items: comments
        .filter((comment) => comment.parentId === null)
        .map((root) =>
          node(root, {
            items: kids(root.id)
              .slice(0, previewLimit)
              .map((reply) => node(reply)),
            continuation: kids(root.id).length > previewLimit ? String(previewLimit) : null,
          }),
        ),
      hasNextPage: false,
      totalRootCount: 1,
    })),

    getReplies: vi.fn(async ({ parentId, continuation, limit }) => {
      const all = kids(parentId);
      const start = Number(continuation ?? 0);

      return {
        items: all.slice(start, start + limit).map((reply) => node(reply)),
        continuation: start + limit < all.length ? String(start + limit) : null,
      };
    }),

    create: vi.fn(async ({ draft }) => {
      clock += 1;

      const comment: Comment = {
        id: `new-${next++}`,
        parentId: draft.parentId,
        author: signedIn
          ? { kind: "authenticated", id: "me", displayName: "Me" }
          : { kind: "guest", displayName: "Guest" },
        body: structuredClone(draft.body),
        timestamps: { createdAt: new Date().toISOString() },
      };

      comments.push(comment);

      return { comment };
    }),

    update: vi.fn(async ({ commentId, draft }) => {
      const comment = comments.find((item) => item.id === commentId)!;
      comment.body = structuredClone(draft.body);
      return { comment: structuredClone(comment) };
    }),

    delete: vi.fn(async ({ commentId }) => {
      comments.splice(
        comments.findIndex((item) => item.id === commentId),
        1,
      );
    }),
  };

  return adapter;
}

const root = stored("root", null, "The root");

const repliesTo = (parentId: string, count: number, label = "Reply") =>
  Array.from({ length: count }, (_, index) =>
    stored(`${parentId}-r${index + 1}`, parentId, `${label} ${index + 1}`),
  );

function show(adapter: ThreadSpoolAdapter, signedIn = false) {
  render(
    <ThreadSpool
      adapter={adapter}
      discussionId="D"
      config={{ allowAnonymous: true }}
      session={
        signedIn
          ? { sessionKey: "me", user: { displayName: "Me" } }
          : { sessionKey: null, user: null }
      }
    />,
  );
}

const cardOf = (text: string) =>
  within(screen.getByText(text).closest<HTMLElement>(".thread-spool-comment")!);

async function postReply(to: string, text: string, signedIn = false) {
  fireEvent.click(cardOf(to).getByRole("button", { name: "Reply" }));

  const form = within(await screen.findByRole("form", { name: "Reply form" }));
  fireEvent.change(form.getByRole("textbox", { name: "Reply" }), { target: { value: text } });
  if (!signedIn)
    fireEvent.change(form.getByRole("textbox", { name: "Name" }), { target: { value: "Guest" } });
  fireEvent.submit(screen.getByRole("form", { name: "Reply form" }));
  await waitFor(() => expect(screen.queryByRole("form", { name: "Reply form" })).toBeNull());
}

const loadMore = () => screen.queryAllByRole("button", { name: "Load more replies" });
const follows = (before: Element, after: Element) =>
  Boolean(before.compareDocumentPosition(after) & Node.DOCUMENT_POSITION_FOLLOWING);

describe("a reply posted where the replies shown may not include it", () => {
  it("shows a reply to a root whose replies are all shown, and announces it", async () => {
    show(backend([root, ...repliesTo("root", 2)]));
    await screen.findByText("Reply 2");
    await postReply("The root", "Posted reply");

    expect(await screen.findByText("Posted reply")).toBeInTheDocument();
    expect(await screen.findByText("Reply posted")).toBeInTheDocument();
    expect(loadMore()).toHaveLength(0);
  });

  it("shows a first reply to a reply, which has nothing loaded", async () => {
    show(backend([root, ...repliesTo("root", 1)]));
    await screen.findByText("Reply 1");
    await postReply("Reply 1", "Posted reply");

    expect(await screen.findByText("Posted reply")).toBeInTheDocument();
    expect(await screen.findByText("Reply posted")).toBeInTheDocument();
    // The only reply not shown is the one just posted, so there is nothing to load.
    expect(loadMore()).toHaveLength(0);
  });

  it("shows a reply to a root whose preview is full, with nothing else to load", async () => {
    show(backend([root, ...repliesTo("root", 3)]));
    await screen.findByText("Reply 3");
    await postReply("The root", "Posted reply");

    expect(await screen.findByText("Posted reply")).toBeInTheDocument();
    expect(await screen.findByText("Reply posted")).toBeInTheDocument();
    expect(loadMore()).toHaveLength(0);
    expect(screen.getByRole("button", { name: "Hide 4 replies" })).toBeInTheDocument();
  });

  it("shows the reply after the load-more button when replies lie between", async () => {
    show(backend([root, ...repliesTo("root", 10)]));
    await screen.findByText("Reply 3");
    await postReply("The root", "Posted reply");

    const posted = await screen.findByText("Posted reply");
    expect(await screen.findByText("Reply posted")).toBeInTheDocument();

    const [button] = loadMore();
    expect(button).toBeDefined();
    expect(follows(screen.getByText("Reply 3"), button)).toBe(true);
    expect(follows(button, posted)).toBe(true);
    expect(screen.getByRole("button", { name: "Hide 11 replies" })).toBeInTheDocument();
  });

  it("shows a reply to a root whose replies were all loaded and revealed", async () => {
    show(backend([root, ...repliesTo("root", 4)]));
    await screen.findByText("Reply 3");
    fireEvent.click(loadMore()[0]);
    await screen.findByText("Reply 4");
    await postReply("The root", "Posted reply");

    expect(await screen.findByText("Posted reply")).toBeInTheDocument();
    expect(await screen.findByText("Reply posted")).toBeInTheDocument();
    expect(loadMore()).toHaveLength(0);
    expect(screen.getByRole("button", { name: "Hide 5 replies" })).toBeInTheDocument();
  });

  it("hands the place to the real reply once loading reaches it, with no duplicate", async () => {
    show(backend([root, ...repliesTo("root", 10)]));
    await screen.findByText("Reply 3");
    await postReply("The root", "Posted reply");
    await screen.findByText("Posted reply");

    fireEvent.click(loadMore()[0]);
    await screen.findByText("Reply 8");
    fireEvent.click(loadMore()[0]);
    await screen.findByText("Reply 10");
    await waitFor(() => expect(loadMore()).toHaveLength(0));
    expect(screen.getAllByText("Posted reply")).toHaveLength(1);
    expect(follows(screen.getByText("Reply 10"), screen.getByText("Posted reply"))).toBe(true);
  });

  it("keeps a reply to a posted reply under it", async () => {
    show(backend([root, ...repliesTo("root", 10)]));
    await screen.findByText("Reply 3");
    await postReply("The root", "Posted reply");
    await screen.findByText("Posted reply");
    await postReply("Posted reply", "Answer to posted");

    expect(await screen.findByText("Answer to posted")).toBeInTheDocument();

    const outer = screen.getByText("Posted reply").closest("li")!;
    expect(outer.contains(screen.getByText("Answer to posted"))).toBe(true);
    // The posted reply's own count never comes from the adapter, so it counts what it holds.
    expect(within(outer).getByRole("button", { name: "Hide 1 reply" })).toBeInTheDocument();
  });

  it("shows an edit of a posted reply, and forgets one that is deleted", async () => {
    const adapter = backend([root, ...repliesTo("root", 10)], true);
    show(adapter, true);
    await screen.findByText("Reply 3");
    await postReply("The root", "Posted reply", true);
    await screen.findByText("Posted reply");

    fireEvent.click(await cardOf("Posted reply").findByRole("button", { name: "Edit" }));

    const form = within(await screen.findByRole("form", { name: "Edit form" }));
    fireEvent.change(form.getByRole("textbox"), { target: { value: "Edited reply" } });
    fireEvent.submit(screen.getByRole("form", { name: "Edit form" }));
    // The textarea holds the new text too, so wait until the form has closed.
    await waitFor(() => expect(screen.queryByRole("form", { name: "Edit form" })).toBeNull());
    expect(screen.getByText("Edited reply")).toBeInTheDocument();
    expect(screen.queryByText("Posted reply")).toBeNull();

    fireEvent.click(await cardOf("Edited reply").findByRole("button", { name: "Delete" }));

    const confirm = within(await screen.findByRole("form", { name: "Delete comment" }));
    fireEvent.click(confirm.getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(screen.queryByText("Edited reply")).toBeNull());
    expect(loadMore().length).toBeGreaterThan(0);
  });
});

describe("an adapter that returns the wrong comment", () => {
  it("does not keep a reply that does not answer the comment posted to", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const adapter = backend([root, ...repliesTo("root", 10)]);
    const create = adapter.create;

    // The comment returned names the root itself as its own parent.
    adapter.create = vi.fn(async (params) => {
      const { comment } = await create(params);
      return { comment: { ...comment, id: "root", parentId: "root" } };
    });

    show(adapter);
    await screen.findByText("Reply 3");
    await postReply("The root", "Posted reply");

    await waitFor(() => expect(warn).toHaveBeenCalled());
    expect(screen.getAllByText("The root")).toHaveLength(1);
    expect(screen.queryByText("Posted reply")).toBeNull();
    expect(loadMore().length).toBeGreaterThan(0);
  });
});

describe("keeping posted replies", () => {
  const first = stored("a", "p", "A");
  const second = stored("b", "p", "B");

  it("keeps a reply once, under its parent", () => {
    const posted = addPostedReply(addPostedReply(noPostedReplies, "p", first), "p", first);
    expect(posted.get("p")).toHaveLength(1);
    expect(addPostedReply(posted, "p", second).get("p")).toHaveLength(2);
  });

  it("replaces an edited reply in its place, and ignores a comment it does not hold", () => {
    const posted = addPostedReply(addPostedReply(noPostedReplies, "p", first), "p", second);
    const edited = { ...first, body: body("Edited") };
    const next = updatePostedReply(posted, edited);
    const [one] = next.get("p")!;

    expect(one.kind === "comment" && one.view.comment.body.source.value).toBe("Edited");
    expect(updatePostedReply(posted, stored("z", "p", "Z"))).toBe(posted);
  });

  it("forgets a deleted reply and the replies kept under it", () => {
    const under = stored("c", "a", "C");
    const posted = addPostedReply(
      addPostedReply(addPostedReply(noPostedReplies, "p", first), "p", second),
      "a",
      under,
    );

    const next = removePostedReply(posted, "a");
    expect(next.get("p")).toHaveLength(1);
    expect(next.has("a")).toBe(false);
    expect(removePostedReply(next, "missing")).toBe(next);
  });
});
