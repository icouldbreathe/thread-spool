import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ThreadSpoolError } from "@/index";
import { alice, bob, openDiscussion, type ThreadSpec } from "./helpers/openDiscussion";

const moderator = { account: alice, moderator: true };

/** A comment called Root, answered by Reply 1, Reply 2 and so on, oldest first. */
const rootWith = (count: number): Record<string, ThreadSpec> => ({
  root: {
    author: bob,
    ago: "5h",
    body: "Root",
    replies: Array.from({ length: count }, (_, index) => ({
      author: bob,
      ago: `${200 - index}m`,
      body: `Reply ${index + 1}`,
    })),
  },
});

/** Root, answered by Child, answered by Grandchild. */
const nested: Record<string, ThreadSpec> = {
  root: {
    author: bob,
    ago: "3h",
    body: "Root",
    replies: [
      {
        author: bob,
        ago: "2h",
        body: "Child",
        replies: [{ author: bob, ago: "1h", body: "Grandchild" }],
      },
    ],
  },
};

const button = (name: string | RegExp) => screen.queryByRole("button", { name });
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const loadMore = () => press("Load more replies");

/** How many of Root's replies the reader sees. They always start at Reply 1. */
function repliesShown() {
  const seen = screen
    .queryAllByText(/^Reply \d+$/)
    .filter((element) => !element.closest("[hidden]"))
    .map((element) => element.textContent);
  expect(seen).toEqual(seen.map((_, index) => `Reply ${index + 1}`));
  return seen.length;
}

const showsReplies = (count: number) => waitFor(() => expect(repliesShown()).toBe(count));

const pressLine = (text: string) =>
  fireEvent.click(
    screen.getByText(text).closest('[role="article"]')!.querySelector("[data-thread-line-hit]")!,
  );

const comesBefore = (first: Element, second: Element) =>
  Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING);

/** A request that waits until the test lets it go. */
function held() {
  let release!: () => void;
  const promise = new Promise<void>((resolve) => (release = resolve));
  return { promise, release: () => act(async () => release()) };
}

const silence = (method: "error" | "warn") =>
  vi.spyOn(console, method).mockImplementation(() => {});

type Discussion = Awaited<ReturnType<typeof openDiscussion>>;

const replyReads = ({ requests }: Discussion) =>
  requests.filter((operation) => operation === "getReplies").length;

/** Posts a comment, after which the library reads the discussion's comments again. */
async function refresh({ form }: Discussion) {
  form("comment").write("Something else");
  await form("comment").submit();
  await waitFor(() => expect(form("comment").text()).toBe(""));
}

async function postReply({ comment, form, isOpen }: Discussion, to: string, text: string) {
  comment(to).press("Reply");
  form("reply").write(text);
  await form("reply").submit();
  await waitFor(() => expect(isOpen("reply")).toBe(false));
}

afterEach(() => vi.restoreAllMocks());

describe("loading replies", () => {
  it("a comment starts with the replies that came with it, and asks for no more", async () => {
    const discussion = await openDiscussion({ comments: rootWith(10) });

    expect(repliesShown()).toBe(3);
    expect(button("Load more replies")).toBeVisible();
    expect(replyReads(discussion)).toBe(0);
  });

  it("more are offered only while there are more", async () => {
    await openDiscussion({ comments: rootWith(3) });

    expect(repliesShown()).toBe(3);
    expect(button("Load more replies")).toBeNull();
  });

  it("with previews off, a comment with replies offers them and one without does not", async () => {
    await openDiscussion({
      comments: { ...rootWith(2), leaf: { author: bob, ago: "1h", body: "No replies" } },
      config: { replyPreviewSize: 0 },
    });
    expect(repliesShown()).toBe(0);
    expect(screen.getAllByRole("button", { name: "Load more replies" })).toHaveLength(1);

    loadMore();
    await showsReplies(2);
  });

  it("each press shows five more, and asks the backend only when it runs out", async () => {
    const discussion = await openDiscussion({ comments: rootWith(20) });
    const steps = [];
    for (const count of [8, 13, 18, 20]) {
      loadMore();
      await showsReplies(count);
      steps.push([count, replyReads(discussion)]);
    }

    expect(steps).toEqual([
      [8, 1],
      [13, 1],
      [18, 2],
      [20, 2],
    ]);
    expect(button("Load more replies")).toBeNull();
  });

  it("marks the button and the list busy, and a second press does nothing", async () => {
    const secondRead = held();
    const discussion = await openDiscussion({
      comments: rootWith(20),
      config: { replyFetchSize: 8 },
      onRequest: (operation, sent) =>
        operation === "getReplies" && sent.filter((name) => name === operation).length > 1
          ? secondRead.promise
          : undefined,
    });
    loadMore();
    await showsReplies(8);
    const list = screen.getByText("Reply 1").closest("[aria-busy]");
    expect(list).toHaveAttribute("aria-busy", "false");

    loadMore();
    loadMore();
    expect(list).toHaveAttribute("aria-busy", "true");
    expect(button("Load more replies")).toHaveAttribute("aria-disabled", "true");
    expect(repliesShown()).toBe(8);

    await secondRead.release();
    await showsReplies(13);
    expect(list).toHaveAttribute("aria-busy", "false");
    expect(button("Load more replies")).not.toHaveAttribute("aria-disabled");
    expect(replyReads(discussion)).toBe(2);
  });

  it("replies stay on screen when a load brings fewer than are shown", async () => {
    const discussion = await openDiscussion({
      comments: rootWith(6),
      config: { replyFetchSize: 2 },
    });
    loadMore();
    await waitFor(() => expect(replyReads(discussion)).toBe(1));
    await waitFor(() => expect(button("Load more replies")).not.toHaveAttribute("aria-disabled"));
    expect(repliesShown()).toBe(3);

    loadMore();
    await showsReplies(4);
  });

  it("a failed load keeps the replies and says so, and trying again carries on", async () => {
    silence("error");
    let failing = true;
    await openDiscussion({
      comments: rootWith(20),
      onRequest: (operation) => {
        if (failing && operation === "getReplies") throw new Error("private detail");
      },
    });
    loadMore();
    expect(await screen.findByText("We couldn’t load replies. Please try again.")).toBeVisible();
    expect(repliesShown()).toBe(3);

    failing = false;
    press("Try again");
    await showsReplies(8);
    expect(button("Try again")).toBeNull();
  });

  it("starts the replies again when the backend rejects its bookmark", async () => {
    let reads = 0;
    await openDiscussion({
      comments: rootWith(20),
      config: { replyRevealIncrement: 10, replyFetchSize: 13 },
      onRequest: (operation) => {
        if (operation !== "getReplies") return;
        reads += 1;
        if (reads === 2) throw new ThreadSpoolError("invalid-continuation");
      },
    });
    loadMore();
    await showsReplies(13);

    loadMore();
    await showsReplies(20);
    expect(button("Try again")).toBeNull();
    expect(reads).toBe(4);
  });

  it("a failed refresh keeps the replies and offers to try again", async () => {
    silence("error");
    let failing = false;
    const discussion = await openDiscussion({
      comments: rootWith(20),
      viewer: moderator,
      onRequest: (operation) => {
        if (failing && operation === "getReplies") throw new Error("down");
      },
    });
    loadMore();
    await showsReplies(8);

    failing = true;
    await refresh(discussion);
    expect(await screen.findByText("We couldn’t load replies. Please try again.")).toBeVisible();
    expect(repliesShown()).toBe(8);

    failing = false;
    press("Try again");
    await waitFor(() => expect(button("Try again")).toBeNull());
    expect(repliesShown()).toBe(8);
  });

  it("a new replyFetchSize starts the replies over", async () => {
    const discussion = await openDiscussion({ comments: rootWith(20) });
    loadMore();
    await showsReplies(8);

    await discussion.change({ config: { replyFetchSize: 10 } });
    // Any request it made on its own would have gone out by now.
    await act(async () => {});
    expect(repliesShown()).toBe(3);
    expect(replyReads(discussion)).toBe(1);

    loadMore();
    await showsReplies(8);
    expect(replyReads(discussion)).toBe(2);
  });
});

describe("hiding replies", () => {
  it("Hide and View keep the reader's place, and count every reply", async () => {
    await openDiscussion({ comments: rootWith(20) });
    loadMore();
    await showsReplies(8);
    const toggle = button("Hide 20 replies")!;
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(document.getElementById(toggle.getAttribute("aria-controls")!)).toContainElement(
      screen.getByText("Reply 1"),
    );

    press("Hide 20 replies");
    expect(repliesShown()).toBe(0);
    expect(button("Load more replies")).toBeNull();
    expect(button("View 20 replies")).toHaveAttribute("aria-expanded", "false");

    press("View 20 replies");
    expect(repliesShown()).toBe(8);
  });

  it("says reply for a single one", async () => {
    await openDiscussion({ comments: rootWith(1) });
    expect(button("Hide 1 reply")).toBeVisible();
  });

  it("hidden replies are not refreshed until they are opened", async () => {
    const discussion = await openDiscussion({ comments: rootWith(20), viewer: moderator });
    loadMore();
    await showsReplies(8);
    press("Hide 20 replies");
    await refresh(discussion);
    expect(replyReads(discussion)).toBe(1);

    press("View 20 replies");
    await waitFor(() => expect(replyReads(discussion)).toBe(2));
    expect(repliesShown()).toBe(8);
  });

  it("hiding replies during a load cancels it, and the reader can press again", async () => {
    const replies = held();
    const discussion = await openDiscussion({
      comments: rootWith(20),
      onRequest: (operation) => (operation === "getReplies" ? replies.promise : undefined),
    });
    const getReplies = vi.spyOn(discussion.adapter, "getReplies");
    loadMore();
    await waitFor(() => expect(getReplies).toHaveBeenCalledOnce());
    press("Hide 20 replies");
    await waitFor(() => expect(getReplies.mock.calls[0]![0].signal!.aborted).toBe(true));

    await replies.release();
    press("View 20 replies");
    expect(repliesShown()).toBe(3);
    expect(button("Try again")).toBeNull();

    await waitFor(() => expect(button("Load more replies")).not.toHaveAttribute("aria-disabled"));
    loadMore();
    await showsReplies(8);
  });
});

describe("a reply the reader posted", () => {
  it("waits after Load more replies until loading reaches it, and shows once", async () => {
    const discussion = await openDiscussion({ comments: rootWith(10), viewer: moderator });
    await postReply(discussion, "Root", "Mine");

    const more = button("Load more replies")!;
    expect(comesBefore(screen.getByText("Reply 3"), more)).toBe(true);
    expect(comesBefore(more, screen.getByText("Mine"))).toBe(true);
    expect(button("Hide 11 replies")).toBeVisible();

    loadMore();
    await showsReplies(8);
    loadMore();
    await showsReplies(10);
    await waitFor(() => expect(button("Load more replies")).toBeNull());
    expect(screen.getAllByText("Mine")).toHaveLength(1);
    expect(comesBefore(screen.getByText("Reply 10"), screen.getByText("Mine"))).toBe(true);
  });

  it("offers nothing more to load when it is the only one missing", async () => {
    const discussion = await openDiscussion({ comments: rootWith(3), viewer: moderator });
    await postReply(discussion, "Root", "Mine");
    expect(screen.getByText("Mine")).toBeVisible();
    expect(button("Load more replies")).toBeNull();
    expect(button("Hide 4 replies")).toBeVisible();

    await postReply(discussion, "Reply 1", "Mine too");
    expect(screen.getByText("Mine too")).toBeVisible();
    expect(button("Load more replies")).toBeNull();
  });

  it("can be answered, edited and deleted while it waits", async () => {
    const discussion = await openDiscussion({ comments: rootWith(10), viewer: moderator });
    const { comment, form, isOpen } = discussion;
    await postReply(discussion, "Root", "Mine");
    await postReply(discussion, "Mine", "An answer");

    const mine = screen.getByText("Mine").closest("li")!;
    expect(mine).toContainElement(screen.getByText("An answer"));
    expect(within(mine).getByRole("button", { name: "Hide 1 reply" })).toBeVisible();

    comment("An answer").press("Edit");
    form("edit").write("A better answer");
    await form("edit").submit();
    await waitFor(() => expect(isOpen("edit")).toBe(false));
    expect(screen.getByText("A better answer")).toBeVisible();
    expect(screen.queryByText("An answer")).toBeNull();

    comment("A better answer").press("Delete");
    await form("delete").submit();
    await waitFor(() => expect(screen.queryByText("A better answer")).toBeNull());
    expect(screen.getByText("Mine")).toBeVisible();
  });
});

describe("thread layout", () => {
  it.each([
    [0, []],
    [1, ["Child"]],
  ])("replies past a maximum depth of %i are hidden, with a warning", async (depth, shown) => {
    const warn = silence("warn");
    const discussion = await openDiscussion({
      comments: nested,
      config: { maxReplyDepth: depth },
    });

    const texts = ["Child", "Grandchild"].filter((text) => screen.queryByText(text));
    expect(texts).toEqual(shown);
    expect(button("Load more replies")).toBeNull();
    expect(replyReads(discussion)).toBe(0);
    expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining("beyond maxReplyDepth"));
  });

  it("indentation stops at the maximum, and deeper replies stay through a refresh", async () => {
    const discussion = await openDiscussion({
      comments: nested,
      viewer: moderator,
      config: { maxIndentationDepth: 1 },
    });
    loadMore();
    await screen.findByText("Grandchild");

    /** The list that holds the comment is drawn one step in from its parent. */
    const isIndented = (text: string) =>
      screen
        .getByText(text)
        .closest("li")!
        .parentElement!.closest("[data-thread-lines], li")!
        .matches("[data-thread-lines]");
    expect(isIndented("Child")).toBe(true);
    expect(isIndented("Grandchild")).toBe(false);

    await refresh(discussion);
    expect(screen.getByText("Grandchild")).toBeVisible();
    expect(discussion.comment("Grandchild").actions()).toContain("Reply");
  });

  it("pressing the thread line hides and shows the replies", async () => {
    await openDiscussion({ comments: rootWith(3) });
    pressLine("Root");
    expect(repliesShown()).toBe(0);

    pressLine("Root");
    expect(repliesShown()).toBe(3);
  });

  it("a deleted comment's replies can still be loaded, hidden and shown", async () => {
    const { root } = rootWith(5);
    await openDiscussion({
      comments: { root: { deleted: true, ago: "5h", replies: root!.replies } },
    });
    expect(repliesShown()).toBe(3);
    loadMore();
    await showsReplies(5);

    pressLine("Deleted comment");
    expect(repliesShown()).toBe(0);
    pressLine("Deleted comment");
    expect(repliesShown()).toBe(5);
  });

  it("with no replies shown, the thread line loads them, or tries again", async () => {
    silence("error");
    let failing = true;
    await openDiscussion({
      comments: rootWith(3),
      config: { replyPreviewSize: 0 },
      onRequest: (operation) => {
        if (failing && operation === "getReplies") throw new Error("down");
      },
    });
    pressLine("Root");
    await screen.findByRole("button", { name: "Try again" });

    failing = false;
    pressLine("Root");
    await showsReplies(3);
  });
});
