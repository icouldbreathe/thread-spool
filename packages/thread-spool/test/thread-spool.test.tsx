import { makeViewer } from "./helpers/viewer";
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
    getViewer: vi.fn().mockResolvedValue(makeViewer({ windowSeconds: 900 })),
    getRoots: vi.fn().mockResolvedValue(rootResult([rootComment], 1)),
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
        session={{ sessionKey: "test-session", user: null }}
        discussionId="test-discussion"
      />,
    );

    // Initial render shows comments header and loading/mounted UI
    expect(screen.getByRole("region", { name: "Comments" })).toBeInTheDocument();

    await waitFor(() => {
      expect(adapter.getViewer).toHaveBeenCalled();
      expect(adapter.getRoots).toHaveBeenCalledWith(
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
    expect(adapter.getRoots).toHaveBeenCalledTimes(1);
  });

  it("renders when wrapped in an external ThreadSpoolProvider", async () => {
    const adapter = createFakeAdapter();

    render(
      <ThreadSpoolProvider
        adapter={adapter}
        session={{ sessionKey: "test-session", user: null }}
        config={{ allowAnonymous: true }}
      >
        <ThreadSpool discussionId="test-discussion" />
      </ThreadSpoolProvider>,
    );

    expect(screen.getByRole("region", { name: "Comments" })).toBeInTheDocument();

    await waitFor(() => {
      expect(adapter.getViewer).toHaveBeenCalled();
      expect(adapter.getRoots).toHaveBeenCalledWith(
        expect.objectContaining({
          discussionId: "test-discussion",
          page: 1,
        }),
      );
    });
  });

  it("refetches the affected query families on error-boundary retry", async () => {
    let broken = false;
    const getRoots = vi.fn().mockResolvedValue(rootResult([rootComment], 1));
    // A comment that fails is kept to its own row, so the failure comes from outside the
    // feed, once the comments have loaded.
    function Prompt() {
      if (broken) throw new Error("private render detail");
      return <p>Recovered render</p>;
    }
    const adapter = createFakeAdapter({ getRoots });
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const refetchQueries = vi.spyOn(queryClient, "refetchQueries");

    // A new components object redraws the prompt.
    const view = () => (
      <CachedDiscussion
        adapter={adapter}
        session={{ sessionKey: "test-session", user: null, onSignIn: () => {} }}
        discussionId="test-discussion"
        queryClient={queryClient}
        components={{ SignInPrompt: Prompt }}
      />
    );
    const { rerender } = render(view());
    await screen.findByText(rootComment.comment.body.source.value);
    broken = true;
    rerender(view());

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
      queryKey: ["viewer", "test-session", "test-discussion"],
    });

    // A single click recovers transient failures: the refetch starts on
    // reset, and the remounted content subscribes to the in-flight fetch.
    await waitFor(() => {
      expect(screen.getByText("Recovered render")).toBeInTheDocument();
    });
    expect(getRoots).toHaveBeenCalledTimes(2);
  });

  it("keeps request failures local even with internal throwOnError enabled", async () => {
    const getRoots = vi.fn().mockRejectedValue(new ThreadSpoolError("unavailable"));
    const adapter = createFakeAdapter({ getRoots });
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, throwOnError: true } },
    });

    render(
      <CachedDiscussion
        adapter={adapter}
        session={{ sessionKey: "test-session", user: null }}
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
    await waitFor(() => expect(getRoots).toHaveBeenCalledTimes(2));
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
        session={{ sessionKey: null, user: null }}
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
    getViewer: vi.fn().mockResolvedValue(makeViewer({ moderator: true, windowSeconds: 300 })),
    delete: vi.fn().mockRejectedValue(new ThreadSpoolError("forbidden")),
  });
  render(
    <ThreadSpool
      adapter={adapter}
      session={{ sessionKey: null, user: null }}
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
    const adapter = createFakeAdapter({ getRoots: vi.fn().mockRejectedValue(error) });
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <CachedDiscussion
        adapter={adapter}
        session={{ sessionKey: null, user: null }}
        discussionId="post-1"
        queryClient={queryClient}
      />,
    );
    await waitFor(() => expect(adapter.getRoots).toHaveBeenCalled());
    await screen.findByText("We couldn’t load comments. Please try again.");
  },
);

it("retains the discussion when the viewer fails under internal boundary defaults", async () => {
  const adapter = createFakeAdapter({
    getViewer: vi.fn().mockRejectedValue(new Error("viewer failure")),
  });
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, throwOnError: true } },
  });
  render(
    <CachedDiscussion
      adapter={adapter}
      session={{ sessionKey: null, user: null }}
      discussionId="post-1"
      queryClient={queryClient}
    />,
  );
  await screen.findByText("Root comment");
  await waitFor(() => expect(adapter.getViewer).toHaveBeenCalled());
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
        session={{ sessionKey: null, user: null }}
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
      getRoots: vi
        .fn()
        .mockResolvedValue(
          rootResult([rootComment], 1, 1, { items: [commentNode(replyOne)], continuation: null }),
        ),
    });
    render(
      <ThreadSpool
        adapter={adapter}
        discussionId="post-1"
        session={{ sessionKey: null, user: null }}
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
        getRoots: vi.fn().mockImplementation(({ page }) => {
          const total = (deleted ? 1 : lastPage) * THREAD_SPOOL_DEFAULTS.commentsPerPage;
          if (page === 1)
            return Promise.resolve(rootResult([{ ...rootComment, directReplyCount: 0 }], 1, total));
          return Promise.resolve(rootResult(deleted ? [] : [last], 1, total));
        }),
        getViewer: vi.fn().mockResolvedValue(makeViewer({ moderator: true, windowSeconds: 3600 })),
        delete: vi.fn().mockImplementation(async () => {
          deleted = true;
        }),
      });
      render(
        <ThreadSpool
          adapter={adapter}
          discussionId="post-1"
          session={{ sessionKey: null, user: null }}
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
        session={{ sessionKey: null, user: null }}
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
        session={{ sessionKey: "signed-in", user: { displayName: "Signed In" } }}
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
      session={{ sessionKey: null, user: null }}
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

it("fills the discussion's other forms with the name a guest posted under", async () => {
  const adapter = createFakeAdapter({
    create: vi.fn().mockResolvedValue({ comment: replyOne.comment }),
  });
  render(
    <ThreadSpool
      adapter={adapter}
      discussionId="post-1"
      session={{ sessionKey: null, user: null }}
      config={{ allowAnonymous: true }}
    />,
  );
  const main = within(await screen.findByRole("form", { name: "Comment form" }));
  expect(main.getByRole("textbox", { name: "Name" })).toHaveValue("");

  fireEvent.click(await screen.findByRole("button", { name: "Reply" }));
  const reply = within(await screen.findByRole("form", { name: "Reply form" }));
  fireEvent.change(reply.getByRole("textbox", { name: "Reply" }), {
    target: { value: "A reply" },
  });
  fireEvent.change(reply.getByRole("textbox", { name: "Name" }), { target: { value: "Robin" } });
  // Typing a name shares nothing until the comment is posted.
  expect(main.getByRole("textbox", { name: "Name" })).toHaveValue("");
  fireEvent.submit(screen.getByRole("form", { name: "Reply form" }));
  await waitFor(() => expect(screen.queryByRole("form", { name: "Reply form" })).toBeNull());

  // The form that was already open and the next reply form both have it.
  expect(main.getByRole("textbox", { name: "Name" })).toHaveValue("Robin");
  fireEvent.click(screen.getAllByRole("button", { name: "Reply" })[0]);
  expect(
    within(await screen.findByRole("form", { name: "Reply form" })).getByRole("textbox", {
      name: "Name",
    }),
  ).toHaveValue("Robin");
});

it("starts on newest whatever its place in the list and reads in the order the reader picks", async () => {
  const adapter = createFakeAdapter();
  render(
    <ThreadSpool
      adapter={adapter}
      session={{ sessionKey: null, user: null }}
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
  expect(adapter.getRoots).toHaveBeenLastCalledWith(expect.objectContaining({ sortBy: "newest" }));
  fireEvent.change(menu, { target: { value: "top" } });
  await waitFor(() =>
    expect(adapter.getRoots).toHaveBeenLastCalledWith(expect.objectContaining({ sortBy: "top" })),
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
        getViewer: vi.fn().mockResolvedValue(makeViewer({ moderator: true, windowSeconds: 900 })),
      })}
      session={{ sessionKey: null, user: null }}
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
