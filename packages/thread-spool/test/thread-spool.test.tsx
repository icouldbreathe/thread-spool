import { THREAD_SPOOL_DEFAULTS } from "@/core/defaults";
import { commentNode, rootResult } from "./fixtures/comments";
import { QueryClient } from "@tanstack/react-query";
import { CachedDiscussion } from "./helpers/cache";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ThreadSpool, ThreadSpoolProvider } from "@/index";
import { ThreadSpoolError } from "@/core/errors";
import type { ThreadSpoolAdapter } from "@/core/types";

import { replyOne, rootComment } from "./fixtures/comments";

vi.setConfig({ testTimeout: 15000 });

function createFakeAdapter(overrides: Partial<ThreadSpoolAdapter> = {}): ThreadSpoolAdapter {
  return {
    getViewerCommentPolicy: vi.fn().mockResolvedValue({
      viewerId: null,
      canModerate: false,
      editWindowSeconds: 900,
    }),
    getRootComments: vi.fn().mockResolvedValue(rootResult([rootComment], 1)),
    getReplies: vi.fn().mockResolvedValue({ items: [], continuation: null }),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    ...overrides,
  };
}

describe("ThreadSpool component", () => {
  it("renders with self-contained convenience overload (adapter prop)", async () => {
    const adapter = createFakeAdapter();

    render(
      <ThreadSpool
        adapter={adapter}
        session={{ sessionKey: "test-session", viewer: null }}
        discussionId="test-discussion"
      />,
    );

    // Initial render shows comments header and loading/mounted UI
    expect(screen.getByRole("region", { name: "Comments" })).toBeInTheDocument();

    await waitFor(() => {
      expect(adapter.getViewerCommentPolicy).toHaveBeenCalled();
      expect(adapter.getRootComments).toHaveBeenCalledWith(
        expect.objectContaining({
          discussionId: "test-discussion",
          page: 1,
        }),
      );
    });

    // Content renders once the root page resolves, and the gate hook
    // shares CommentFeed's query, so the root page fetches exactly once.
    await waitFor(() => {
      expect(screen.getByText("Root comment")).toBeInTheDocument();
    });
    expect(adapter.getRootComments).toHaveBeenCalledTimes(1);
  });

  it("renders when wrapped in an external ThreadSpoolProvider", async () => {
    const adapter = createFakeAdapter();

    render(
      <ThreadSpoolProvider
        adapter={adapter}
        session={{ sessionKey: "test-session", viewer: null }}
        config={{ allowAnonymous: true }}
      >
        <ThreadSpool discussionId="test-discussion" />
      </ThreadSpoolProvider>,
    );

    expect(screen.getByRole("region", { name: "Comments" })).toBeInTheDocument();

    await waitFor(() => {
      expect(adapter.getViewerCommentPolicy).toHaveBeenCalled();
      expect(adapter.getRootComments).toHaveBeenCalledWith(
        expect.objectContaining({
          discussionId: "test-discussion",
          page: 1,
        }),
      );
    });
  });

  it("refetches the affected query families on error-boundary retry", async () => {
    let broken = true;
    const getRootComments = vi.fn().mockResolvedValue(rootResult([rootComment], 1));
    function Content() {
      if (broken) throw new Error("private render detail");
      return <p>Recovered render</p>;
    }
    const adapter = createFakeAdapter({ getRootComments });
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const refetchQueries = vi.spyOn(queryClient, "refetchQueries");

    render(
      <CachedDiscussion
        adapter={adapter}
        session={{ sessionKey: "test-session", viewer: null }}
        discussionId="test-discussion"
        queryClient={queryClient}
        components={{ CommentContent: Content }}
      />,
    );

    await screen.findByText("We couldn’t display the discussion. Please try again.");
    expect(screen.queryByText("private render detail")).toBeNull();
    broken = false;
    act(() => {
      screen.getByText("Try again").click();
    });

    // The reset refetches the discussion's query families instead of
    // reloading the page.
    expect(refetchQueries).toHaveBeenCalledWith({
      queryKey: ["comments", "test-discussion"],
    });
    expect(refetchQueries).toHaveBeenCalledWith({
      queryKey: ["viewerPolicy", "test-session"],
    });

    // A single click recovers transient failures: the refetch starts on
    // reset, and the remounted content subscribes to the in-flight fetch.
    await waitFor(() => {
      expect(screen.getByText("Recovered render")).toBeInTheDocument();
    });
    expect(getRootComments).toHaveBeenCalledTimes(2);
  });

  it("keeps request failures local even with internal throwOnError enabled", async () => {
    const getRootComments = vi.fn().mockRejectedValue(new ThreadSpoolError("unavailable"));
    const adapter = createFakeAdapter({ getRootComments });
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, throwOnError: true } },
    });

    render(
      <CachedDiscussion
        adapter={adapter}
        session={{ sessionKey: "test-session", viewer: null }}
        discussionId="test-discussion"
        queryClient={queryClient}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText("Try again")).toBeInTheDocument();
    });

    act(() => {
      screen.getByText("Try again").click();
    });

    expect(screen.queryByText("We couldn’t display the discussion. Please try again.")).toBeNull();
    await waitFor(() => expect(getRootComments).toHaveBeenCalledTimes(2));
    expect(screen.queryByText("Root comment")).toBeNull();
  });
});

it.each([
  new Error("private backend detail"),
  new DOMException("private backend detail", "AbortError"),
])(
  "shows local mutation feedback and retains input for independent failures: %s",
  async (error) => {
    const report = vi.spyOn(console, "error").mockImplementation(() => {});
    const adapter = createFakeAdapter({ create: vi.fn().mockRejectedValue(error) });
    render(
      <ThreadSpool
        adapter={adapter}
        session={{ sessionKey: null, viewer: null }}
        discussionId="post-1"
        config={{ allowAnonymous: true }}
      />,
    );
    const input = await screen.findByRole("textbox", { name: "Comment text" });
    fireEvent.change(input, { target: { value: "Unsaved comment" } });
    fireEvent.change(screen.getByRole("textbox", { name: "Name" }), { target: { value: "Guest" } });
    fireEvent.submit(screen.getByRole("form", { name: "Comment form" }));
    await screen.findByText(
      "Something went wrong while posting. Check the discussion before trying again.",
    );
    expect(input).toHaveValue("Unsaved comment");
    expect(screen.queryByText("private backend detail")).toBeNull();
    expect(report).toHaveBeenCalledWith("Failed to post comment:", error);
  },
);

it("displays a failed delete beside its comment", async () => {
  const adapter = createFakeAdapter({
    getViewerCommentPolicy: vi
      .fn()
      .mockResolvedValue({ viewerId: null, canModerate: true, editWindowSeconds: 300 }),
    delete: vi.fn().mockRejectedValue(new ThreadSpoolError("forbidden")),
  });
  render(
    <ThreadSpool
      adapter={adapter}
      session={{ sessionKey: null, viewer: null }}
      discussionId="post-1"
    />,
  );
  fireEvent.click(await screen.findByRole("button", { name: "Delete" }));
  fireEvent.click(
    within(await screen.findByRole("form", { name: "Delete comment" })).getByRole("button", {
      name: "Delete",
    }),
  );
  await screen.findByText("You don’t have permission to do that.");
  expect(screen.getByText("Root comment")).toBeInTheDocument();
});

it.each([null, "private failure", new DOMException("cancelled", "AbortError")])(
  "handles nonstandard read rejection without leaking it: %s",
  async (error) => {
    const adapter = createFakeAdapter({ getRootComments: vi.fn().mockRejectedValue(error) });
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <CachedDiscussion
        adapter={adapter}
        session={{ sessionKey: null, viewer: null }}
        discussionId="post-1"
        queryClient={queryClient}
      />,
    );
    await waitFor(() => expect(adapter.getRootComments).toHaveBeenCalled());
    await screen.findByText("We couldn’t load comments. Please try again.");
  },
);

it("retains the discussion when viewer policy fails under internal boundary defaults", async () => {
  const adapter = createFakeAdapter({
    getViewerCommentPolicy: vi.fn().mockRejectedValue(new Error("policy failure")),
  });
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, throwOnError: true } },
  });
  render(
    <CachedDiscussion
      adapter={adapter}
      session={{ sessionKey: null, viewer: null }}
      discussionId="post-1"
      queryClient={queryClient}
    />,
  );
  await screen.findByText("Root comment");
  await waitFor(() => expect(adapter.getViewerCommentPolicy).toHaveBeenCalled());
  expect(screen.queryByText("We couldn’t display the discussion. Please try again.")).toBeNull();
  expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Delete" })).toBeNull();
});

// Branch start, incremental and background recovery are covered by reply-collections and comment-tree suites.

describe("bounded interaction fixes", () => {
  it("closes a posted inline reply on the write's own tick", async () => {
    const adapter = createFakeAdapter({
      create: vi.fn().mockResolvedValue({ comment: replyOne.comment }),
    });
    render(
      <ThreadSpool
        adapter={adapter}
        discussionId="post-1"
        session={{ sessionKey: null, viewer: null }}
        config={{ allowAnonymous: true }}
      />,
    );
    await screen.findByText("Root comment");
    fireEvent.click(screen.getByRole("button", { name: "Reply" }));
    const form = within(await screen.findByRole("form", { name: "Reply form" }));
    const input = form.getByRole("textbox", { name: "Reply" });
    fireEvent.change(input, { target: { value: "A single reply" } });
    fireEvent.change(form.getByRole("textbox", { name: "Name" }), { target: { value: "Guest" } });
    // A form cannot submit twice before its write lands.
    fireEvent.click(form.getByRole("button", { name: "Reply" }));
    expect(form.getByRole("button", { name: "Replying" })).toBeDisabled();
    expect(input).toBeDisabled();
    fireEvent.click(form.getByRole("button", { name: "Replying" }));
    await waitFor(() => expect(screen.queryByRole("form", { name: "Reply form" })).toBeNull());
    expect(adapter.create).toHaveBeenCalledTimes(1);
  });

  it("provides a focusable toggle for expanded and collapsed replies", async () => {
    const adapter = createFakeAdapter({
      getRootComments: vi
        .fn()
        .mockResolvedValue(
          rootResult([rootComment], 1, 1, { items: [commentNode(replyOne)], continuation: null }),
        ),
    });
    render(
      <ThreadSpool
        adapter={adapter}
        discussionId="post-1"
        session={{ sessionKey: null, viewer: null }}
      />,
    );
    await screen.findByText("First reply");
    const hide = screen.getByRole("button", { name: "Hide 2 replies" });
    hide.focus();
    expect(hide).toHaveFocus();
    expect(hide).toHaveAttribute("aria-expanded", "true");
    // The button names the region it shows and hides.
    const controlled = document.getElementById(hide.getAttribute("aria-controls")!);
    expect(controlled).toContainElement(screen.getByText("First reply"));
    fireEvent.click(hide);
    const show = screen.getByRole("button", { name: "View 2 replies" });
    expect(show).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByText("First reply")).not.toBeVisible();
    fireEvent.click(show);
    await screen.findByText("First reply");
    expect(screen.getByRole("button", { name: "Hide 2 replies" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });

  it.each([2, 3])(
    "returns to remaining comments after deleting the sole comment on page %i",
    async (lastPage) => {
      let deleted = false;
      const last = {
        ...rootComment,
        directReplyCount: 0,
        comment: {
          ...rootComment.comment,
          id: "last",
          body: { source: { value: "Last comment", mimeType: "text/plain" } },
        },
      };
      const adapter = createFakeAdapter({
        getRootComments: vi.fn().mockImplementation(({ page }) => {
          const total = (deleted ? 1 : lastPage) * THREAD_SPOOL_DEFAULTS.commentsPerPage;
          if (page === 1)
            return Promise.resolve(rootResult([{ ...rootComment, directReplyCount: 0 }], 1, total));
          return Promise.resolve(rootResult(deleted ? [] : [last], 1, total));
        }),
        getViewerCommentPolicy: vi
          .fn()
          .mockResolvedValue({ viewerId: null, canModerate: true, editWindowSeconds: 3600 }),
        delete: vi.fn().mockImplementation(async () => {
          deleted = true;
        }),
      });
      render(
        <ThreadSpool
          adapter={adapter}
          discussionId="post-1"
          session={{ sessionKey: null, viewer: null }}
        />,
      );
      await screen.findByText("Root comment");
      fireEvent.click(screen.getByRole("button", { name: String(lastPage) }));
      await screen.findByText("Last comment");
      fireEvent.click(await screen.findByRole("button", { name: "Delete" }));
      fireEvent.click(
        within(await screen.findByRole("form", { name: "Delete comment" })).getByRole("button", {
          name: "Delete",
        }),
      );

      await screen.findByText("Root comment");
      expect(screen.queryByText(/No comments yet/)).toBeNull();
      expect(screen.queryByText(/No comments on this page/)).toBeNull();
      // One page is left, so once the count settles there is nothing to page through.
      await waitFor(() => expect(screen.queryByRole("button", { name: "2" })).toBeNull());
    },
  );
});

// Legacy records must not become form state or be modified by the library.
it.each([
  JSON.stringify({ input: "Saved text", displayName: "Saver" }),
  JSON.stringify({ input: "", displayName: "Saver" }),
  "{not json",
])("ignores legacy browser input across typing and session changes: %s", async (saved) => {
  const key = "thread-spool:draft:post-1";
  localStorage.setItem(key, saved);
  const get = vi.spyOn(Storage.prototype, "getItem");
  const set = vi.spyOn(Storage.prototype, "setItem");
  const remove = vi.spyOn(Storage.prototype, "removeItem");
  const adapter = createFakeAdapter();
  try {
    const { rerender, unmount } = render(
      <ThreadSpool
        adapter={adapter}
        discussionId="post-1"
        session={{ sessionKey: null, viewer: null }}
      />,
    );
    const input = await screen.findByRole("textbox", { name: "Comment text" });
    const name = screen.getByRole("textbox", { name: "Name" });
    expect(input).toHaveValue("");
    expect(name).toHaveValue("");
    fireEvent.change(input, { target: { value: "Fresh comment" } });
    fireEvent.change(name, { target: { value: "Fresh guest" } });
    rerender(
      <ThreadSpool
        adapter={adapter}
        discussionId="post-1"
        session={{ sessionKey: "signed-in", viewer: { displayName: "Signed In" } }}
      />,
    );
    expect(await screen.findByRole("textbox", { name: "Comment text" })).toHaveValue(
      "Fresh comment",
    );
    unmount();
    expect(get).not.toHaveBeenCalled();
    expect(set).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
  } finally {
    get.mockRestore();
    set.mockRestore();
    remove.mockRestore();
  }
  expect(localStorage.getItem(key)).toBe(saved);
});

it("successful inline reply preserves unfinished main input", async () => {
  const adapter = createFakeAdapter({
    create: vi.fn().mockResolvedValue({ comment: replyOne.comment }),
  });
  render(
    <ThreadSpool
      adapter={adapter}
      discussionId="post-1"
      session={{ sessionKey: null, viewer: null }}
      config={{ allowAnonymous: true }}
    />,
  );
  const main = within(await screen.findByRole("form", { name: "Comment form" }));
  fireEvent.change(main.getByRole("textbox", { name: "Comment text" }), {
    target: { value: "Main work in progress" },
  });
  fireEvent.change(main.getByRole("textbox", { name: "Name" }), {
    target: { value: "Main guest" },
  });
  fireEvent.click(await screen.findByRole("button", { name: "Reply" }));
  const reply = within(await screen.findByRole("form", { name: "Reply form" }));
  fireEvent.change(reply.getByRole("textbox", { name: "Reply" }), {
    target: { value: "Separate reply" },
  });
  fireEvent.change(reply.getByRole("textbox", { name: "Name" }), {
    target: { value: "Reply guest" },
  });
  fireEvent.submit(screen.getByRole("form", { name: "Reply form" }));
  await waitFor(() => expect(screen.queryByRole("form", { name: "Reply form" })).toBeNull());
  expect(document.querySelector("[data-status]")).toBeNull();
  expect(main.getByRole("textbox", { name: "Comment text" })).toHaveValue("Main work in progress");
  expect(main.getByRole("textbox", { name: "Name" })).toHaveValue("Main guest");
});

it("starts on newest whatever its place in the list and reads in the order the reader picks", async () => {
  const adapter = createFakeAdapter();
  render(
    <ThreadSpool
      adapter={adapter}
      session={{ sessionKey: null, viewer: null }}
      discussionId="sorted"
      config={{
        sortOptions: [
          { value: "top", label: "Top" },
          { value: "newest", label: "Newest" },
          { value: "oldest", label: "Oldest" },
        ],
      }}
    />,
  );
  const menu = await screen.findByRole("combobox", { name: "Sort comments" });
  expect(adapter.getRootComments).toHaveBeenLastCalledWith(
    expect.objectContaining({ sortBy: "newest" }),
  );
  fireEvent.change(menu, { target: { value: "top" } });
  await waitFor(() =>
    expect(adapter.getRootComments).toHaveBeenLastCalledWith(
      expect.objectContaining({ sortBy: "top" }),
    ),
  );
});

it.each([
  ["no options", []],
  ["no newest", [{ value: "oldest", label: "Oldest" }]],
  ["a missing label", [{ value: "newest", label: "" }]],
  [
    "a repeated value",
    [
      { value: "newest", label: "Newest" },
      { value: "newest", label: "Latest" },
    ],
  ],
])("rejects sort configuration with %s", (_name, sortOptions) => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  expect(() =>
    render(
      <ThreadSpool adapter={createFakeAdapter()} discussionId="bad" config={{ sortOptions }} />,
    ),
  ).toThrow("Invalid ThreadSpool configuration: sortOptions");
  vi.restoreAllMocks();
});

it("passes form help to the composer, reply and edit forms", async () => {
  render(
    <ThreadSpool
      adapter={createFakeAdapter({
        getViewerCommentPolicy: vi.fn().mockResolvedValue({
          viewerId: null,
          canModerate: true,
          editWindowSeconds: 900,
        }),
      })}
      session={{ sessionKey: null, viewer: null }}
      discussionId="form-help"
      config={{
        allowAnonymous: true,
        formHelp: { information: { title: "Discussion rules", body: "Be kind." } },
      }}
    />,
  );
  const helpIn = async (name: string) =>
    within(await screen.findByRole("form", { name })).getByRole("button", {
      name: "Discussion rules",
    });
  expect(await helpIn("Comment form")).toBeInTheDocument();
  fireEvent.click(await screen.findByRole("button", { name: "Reply" }));
  expect(await helpIn("Reply form")).toBeInTheDocument();
  // A card offers its other actions once its open form has closed.
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  fireEvent.click(await screen.findByRole("button", { name: "Edit" }));
  expect(await helpIn("Edit form")).toBeInTheDocument();
});
