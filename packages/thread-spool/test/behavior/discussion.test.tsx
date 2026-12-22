import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  ThreadSpool,
  ThreadSpoolError,
  ThreadSpoolProvider,
  type ThreadSpoolAdapter,
  type ThreadSpoolConfig,
} from "@/index";
import { alice, bob, openDiscussion } from "./helpers/openDiscussion";

const hello = { author: alice, ago: "5m", body: "Hello" } as const;
const signedIn = { account: alice };
const tryAgain = () => screen.findByRole("button", { name: "Try again" });

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("an empty discussion", () => {
  it("invites the first comment, unless it is locked", async () => {
    const { change } = await openDiscussion({ comments: {} });
    const title = await screen.findByText("No comments yet.");
    expect(screen.getByText("Be the first!")).toBeVisible();
    // A face waits where the first comment's picture will be.
    const face = title.parentElement!.previousElementSibling!.firstElementChild;
    expect(face).toHaveAttribute("aria-hidden", "true");

    await change({ locked: true });
    expect(title).toBeVisible();
    expect(screen.queryByText("Be the first!")).toBeNull();
  });
});

describe("the first load", () => {
  const oneOrder = [{ value: "newest", label: "Newest" }];

  it.each<[string, ThreadSpoolConfig, number, boolean]>([
    ["three rows and the sort menu", {}, 3, true],
    ["no more rows than fit on a page", { commentsPerPage: 2 }, 2, true],
    ["no sort menu where there is one order", { sortOptions: oneOrder }, 3, false],
  ])("is announced, and holds the place of %s", async (_what, config, rows, sort) => {
    let release!: () => void;
    const loading = new Promise<void>((resolve) => (release = resolve));
    const { announcement } = await openDiscussion({
      comments: { hello },
      config,
      onRequest: (operation) => (operation === "getRoots" ? loading : undefined),
      waitForComments: false,
    });
    expect(announcement()).toBe("Loading comments");
    const status = screen.getByRole("status");
    expect(status.querySelectorAll("li")).toHaveLength(rows);
    // Drawn, but not read out: the list of rows, and a block for the sort menu.
    expect(status.querySelectorAll(':scope > [aria-hidden="true"]')).toHaveLength(sort ? 2 : 1);

    await act(async () => release());
    expect(await screen.findByText("Hello")).toBeVisible();
    expect(announcement()).toBe("");
  });
});

describe("a failure", () => {
  const down = new Error("private detail");
  const logged = () => vi.mocked(console.error).mock.calls;

  it.each([
    ["getRoots", "Failed to load comments:", down],
    // A backend can reject with nothing at all.
    ["getRoots", "Failed to load comments:", null],
    ["getReplies", "Failed to load replies:", down],
    ["getViewer", "Failed to load viewer:", down],
    ["create", "Failed to post comment:", down],
    ["update", "Failed to edit comment:", down],
    ["delete", "Failed to delete comment:", down],
  ] as const)("of %s is logged once as %j, with the backend's error: %s", async (...row) => {
    const [failing, message, error] = row;
    const discussion = await openDiscussion({
      comments: {
        hello: { ...hello, replies: [{ author: bob, ago: "4m", body: "Reply" }] },
        other: { author: bob, ago: "10m", body: "Other" },
      },
      viewer: signedIn,
      config: { replyPreviewSize: 0 },
      onRequest: (operation) =>
        operation === failing ? Promise.reject(error as Error) : undefined,
    });

    if (failing === "getRoots") {
      expect(await screen.findByText("We couldn’t load comments. Please try again.")).toBeVisible();
    } else if (failing === "getReplies") {
      fireEvent.click(screen.getByRole("button", { name: "Load more replies" }));
      await tryAgain();
    } else if (failing !== "getViewer") {
      const kind = ({ create: "comment", update: "edit", delete: "delete" } as const)[failing];
      if (kind === "edit") discussion.comment("Hello").press("Edit");
      if (kind === "delete") discussion.comment("Hello").press("Delete");
      if (kind !== "delete") discussion.form(kind).write("Changed");
      await discussion.form(kind).submit();
      await waitFor(() => expect(discussion.form(kind).error()).not.toBeNull());
    }

    // One for each request that failed, however many comments wait for the answer.
    const failed = () => discussion.requests.filter((operation) => operation === failing);
    await waitFor(() => expect(logged().length).toBeGreaterThan(0));
    await waitFor(() => expect(logged()).toEqual(failed().map(() => [message, error])));
    expect(document.body).not.toHaveTextContent("private detail");
  });

  it.each([
    ["unavailable", "three times", 3],
    ["forbidden", "once", 1],
  ] as const)("to load that is %s is tried %s", async (code, _times, tries) => {
    const { requests } = await openDiscussion({
      comments: { hello },
      onRequest: (operation) => {
        if (operation === "getRoots" || operation === "getViewer") throw new ThreadSpoolError(code);
      },
    });
    const count = (operation: string) => requests.filter((each) => each === operation).length;
    // The tries are a second or more apart.
    await screen.findByRole("button", { name: "Try again" }, { timeout: 8000 });
    await waitFor(() => expect(logged()).toHaveLength(2));
    expect([count("getRoots"), count("getViewer")]).toEqual([tries, tries]);
  });
});

describe("a mistake in the host's setup is named", () => {
  const working = async () => (await openDiscussion({ comments: { hello } })).adapter;

  it("a provider without an adapter", () => {
    // @ts-expect-error A host without types can leave it out.
    expect(() => render(<ThreadSpoolProvider />)).toThrow("requires an adapter");
  });

  it.each(["discussion", "provider"])("a %s whose adapter is swapped", async (owner) => {
    const adapter = await working();
    const view = (adapter: ThreadSpoolAdapter) =>
      owner === "discussion" ? (
        <ThreadSpool adapter={adapter} discussionId="discussion" />
      ) : (
        <ThreadSpoolProvider adapter={adapter}>
          <ThreadSpool discussionId="discussion" />
        </ThreadSpoolProvider>
      );
    const { rerender } = render(view(adapter));
    rerender(view(adapter));
    expect(() => rerender(view({ ...adapter }))).toThrow("Remount ThreadSpoolProvider");
  });

  it.each([
    ["session", { session: { sessionKey: null, user: null } }],
    ["config", { config: { allowAnonymous: true } }],
  ])("a %s given to a discussion inside a provider", async (_option, misplaced) => {
    const adapter = await working();
    // The types refuse this too.
    const props = { discussionId: "discussion", ...misplaced } as { discussionId: string };
    expect(() =>
      render(
        <ThreadSpoolProvider adapter={adapter}>
          <ThreadSpool {...props} />
        </ThreadSpoolProvider>,
      ),
    ).toThrow("ThreadSpool session and config require an adapter");
  });
});
