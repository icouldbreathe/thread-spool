import { QueryClient } from "@tanstack/react-query";
import { CachedDiscussion } from "./helpers/cache";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ThreadSpool, ThreadSpoolProvider } from "@/index";
import { OperationError } from "@/core/errors";
import type { CommentPage, ThreadSpoolAdapter } from "@/core/types";

import { replyOne, replyTwo, rootComment } from "./fixtures/comments";

function createFakeAdapter(overrides: Partial<ThreadSpoolAdapter> = {}): ThreadSpoolAdapter {
  return {
    getViewerCommentPolicy: vi.fn().mockResolvedValue({
      identity: null,
      canModerate: false,
      editWindowSeconds: 900,
    }),
    list: vi.fn().mockResolvedValue({
      comments: [rootComment],
      page: 1,
      totalPages: 1,
    }),
    listFirstRepliesBatch: vi.fn().mockResolvedValue({}),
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
      <ThreadSpool adapter={adapter} sessionKey="test-session" discussionId="test-discussion" />,
    );

    // Initial render shows comments header and loading/mounted UI
    expect(screen.getByText("Comments")).toBeInTheDocument();

    await waitFor(() => {
      expect(adapter.getViewerCommentPolicy).toHaveBeenCalled();
      expect(adapter.list).toHaveBeenCalledWith(
        expect.objectContaining({
          discussionId: "test-discussion",
          page: 1,
        }),
      );
    });

    // Content renders once the root page resolves, and the gate hook
    // shares CommentList's query, so the root page fetches exactly once.
    await waitFor(() => {
      expect(screen.getByText("Root comment")).toBeInTheDocument();
    });
    expect(adapter.list).toHaveBeenCalledTimes(1);
  });

  it("renders when wrapped in an external ThreadSpoolProvider", async () => {
    const adapter = createFakeAdapter();

    render(
      <ThreadSpoolProvider
        adapter={adapter}
        sessionKey="test-session"
        config={{ allowAnonymous: true }}
      >
        <ThreadSpool discussionId="test-discussion" />
      </ThreadSpoolProvider>,
    );

    expect(screen.getByText("Comments")).toBeInTheDocument();

    await waitFor(() => {
      expect(adapter.getViewerCommentPolicy).toHaveBeenCalled();
      expect(adapter.list).toHaveBeenCalledWith(
        expect.objectContaining({
          discussionId: "test-discussion",
          page: 1,
        }),
      );
    });
  });

  it("refetches the affected query families on error-boundary retry", async () => {
    let broken = true;
    const list = vi.fn().mockResolvedValue({ comments: [rootComment], page: 1, totalPages: 1 });
    function Content() {
      if (broken) throw new Error("private render detail");
      return <p>Recovered render</p>;
    }
    const adapter = createFakeAdapter({ list });
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const refetchQueries = vi.spyOn(queryClient, "refetchQueries");

    render(
      <CachedDiscussion
        adapter={adapter}
        sessionKey="test-session"
        discussionId="test-discussion"
        queryClient={queryClient}
        components={{ CommentContent: Content }}
      />,
    );

    await screen.findByText("Something went wrong while displaying the discussion.");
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
      queryKey: ["replies", "test-discussion"],
    });
    expect(refetchQueries).toHaveBeenCalledWith({
      queryKey: ["viewerPolicy", "test-session"],
    });

    // A single click recovers transient failures: the refetch starts on
    // reset, and the remounted content subscribes to the in-flight fetch.
    await waitFor(() => {
      expect(screen.getByText("Recovered render")).toBeInTheDocument();
    });
    expect(list).toHaveBeenCalledTimes(2);
  });

  it("keeps request failures local even with internal throwOnError enabled", async () => {
    const list = vi.fn().mockRejectedValue(new OperationError("unavailable"));
    const adapter = createFakeAdapter({ list });
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, throwOnError: true } },
    });

    render(
      <CachedDiscussion
        adapter={adapter}
        sessionKey="test-session"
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

    expect(screen.queryByText("Something went wrong while displaying the discussion.")).toBeNull();
    await waitFor(() => expect(list).toHaveBeenCalledTimes(2));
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
    render(<ThreadSpool adapter={adapter} sessionKey={null} discussionId="post-1" />);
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
      .mockResolvedValue({ identity: null, canModerate: true, editWindowSeconds: 300 }),
    delete: vi.fn().mockRejectedValue(new OperationError("forbidden")),
  });
  render(<ThreadSpool adapter={adapter} sessionKey={null} discussionId="post-1" />);
  fireEvent.click(await screen.findByRole("button", { name: "Delete" }));
  await screen.findByText("You don’t have permission to do that.");
  expect(screen.getByText("Root comment")).toBeInTheDocument();
});

it.each([null, "private failure", new DOMException("cancelled", "AbortError")])(
  "handles nonstandard read rejection without leaking it: %s",
  async (error) => {
    const adapter = createFakeAdapter({ list: vi.fn().mockRejectedValue(error) });
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <CachedDiscussion
        adapter={adapter}
        sessionKey={null}
        discussionId="post-1"
        queryClient={queryClient}
      />,
    );
    await waitFor(() => expect(adapter.list).toHaveBeenCalled());
    await screen.findByText("Something went wrong while loading comments. Please try again.");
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
      sessionKey={null}
      discussionId="post-1"
      queryClient={queryClient}
    />,
  );
  await screen.findByText("Root comment");
  await waitFor(() => expect(adapter.getViewerCommentPolicy).toHaveBeenCalled());
  expect(screen.queryByText("Something went wrong while displaying the discussion.")).toBeNull();
  expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Delete" })).toBeNull();
});

describe("local reply recovery", () => {
  it("offers a focusable retry when the first reply page fails", async () => {
    const adapter = createFakeAdapter({
      listFirstRepliesBatch: vi
        .fn()
        .mockRejectedValueOnce(new OperationError("unavailable"))
        .mockResolvedValue({ "root-1": { comments: [replyOne], page: 1, totalPages: 1 } }),
    });
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <CachedDiscussion
        adapter={adapter}
        sessionKey={null}
        discussionId="post-1"
        queryClient={queryClient}
      />,
    );

    await screen.findByText("We couldn’t confirm that the request completed.");
    const retry = screen.getByRole("button", { name: "Try again" });
    retry.focus();
    expect(retry).toHaveFocus();
    expect(screen.getByText("Root comment")).toBeInTheDocument();
    fireEvent.click(retry);

    await screen.findByText("First reply");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByText("Root comment")).toBeInTheDocument();
  });

  it("retries a failed later page while preserving loaded replies", async () => {
    const adapter = createFakeAdapter({
      list: vi.fn().mockImplementation(({ parentId }) => {
        if (parentId) return Promise.reject(new OperationError("unavailable"));
        return Promise.resolve({ comments: [rootComment], page: 1, totalPages: 1 });
      }),
      listFirstRepliesBatch: vi
        .fn()
        .mockResolvedValue({ "root-1": { comments: [replyOne], page: 1, totalPages: 2 } }),
    });
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <CachedDiscussion
        adapter={adapter}
        sessionKey={null}
        discussionId="post-1"
        queryClient={queryClient}
        config={{ allowAnonymous: true, repliesPerPage: 1 }}
      />,
    );

    await screen.findByText("First reply");
    fireEvent.click(screen.getByRole("button", { name: "Load more replies.." }));
    const retry = await screen.findByRole("button", { name: "Try again" });
    expect(screen.getByText("First reply")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Load more replies.." })).toBeNull();

    let resolvePage!: (page: CommentPage) => void;
    const pendingPage = new Promise<CommentPage>((resolve) => {
      resolvePage = resolve;
    });
    vi.mocked(adapter.list).mockReturnValueOnce(pendingPage);
    fireEvent.click(retry);
    await waitFor(() => expect(retry).toBeDisabled());
    expect(screen.getByText("First reply")).toBeInTheDocument();
    await act(async () => {
      resolvePage({ comments: [replyTwo], page: 2, totalPages: 2 });
    });

    await screen.findByText("Second reply");
    expect(screen.getByText("First reply")).toBeInTheDocument();
    expect(adapter.list).toHaveBeenLastCalledWith(
      expect.objectContaining({ parentId: "root-1", page: 2 }),
    );
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("retries a failed refresh while keeping existing replies mounted", async () => {
    const adapter = createFakeAdapter({
      listFirstRepliesBatch: vi
        .fn()
        .mockResolvedValueOnce({ "root-1": { comments: [replyOne], page: 1, totalPages: 1 } })
        .mockRejectedValueOnce(new OperationError("unavailable")),
    });
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <CachedDiscussion
        adapter={adapter}
        sessionKey={null}
        discussionId="post-1"
        queryClient={queryClient}
        config={{ allowAnonymous: true, repliesPerPage: 1 }}
      />,
    );

    const existingReply = await screen.findByText("First reply");
    await act(async () => {
      await queryClient.invalidateQueries({ queryKey: ["replies", "post-1", "root-1"] });
    });
    const retry = await screen.findByRole("button", { name: "Try again" });
    expect(existingReply).toBeInTheDocument();
    let resolvePages!: (pages: Readonly<Record<string, CommentPage>>) => void;
    const pendingPages = new Promise<Readonly<Record<string, CommentPage>>>((resolve) => {
      resolvePages = resolve;
    });
    vi.mocked(adapter.listFirstRepliesBatch).mockReturnValueOnce(pendingPages);
    fireEvent.click(retry);
    await waitFor(() => expect(retry).toBeDisabled());
    expect(screen.getByRole("button", { name: "Load more replies.." })).toBeDisabled();
    await act(async () => {
      resolvePages({ "root-1": { comments: [replyOne], page: 1, totalPages: 2 } });
    });

    await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
    expect(screen.getByText("First reply")).toBe(existingReply);
  });
});

describe("bounded interaction fixes", () => {
  it("keeps a posted inline reply disabled until its success state closes", async () => {
    const adapter = createFakeAdapter({ create: vi.fn().mockResolvedValue(replyOne) });
    render(<ThreadSpool adapter={adapter} discussionId="post-1" sessionKey={null} />);
    await screen.findByText("Root comment");
    fireEvent.click(screen.getByRole("button", { name: "Reply" }));
    const form = within(await screen.findByRole("form", { name: "Reply form" }));
    const input = form.getByRole("textbox", { name: "Reply" });
    fireEvent.change(input, { target: { value: "A single reply" } });
    fireEvent.change(form.getByRole("textbox", { name: "Name" }), { target: { value: "Guest" } });
    fireEvent.click(form.getByRole("button", { name: "Reply" }));
    await form.findByText("Posted!");

    const submit = form.getByRole("button", { name: "Reply" });
    expect(submit).toBeDisabled();
    expect(input).toBeDisabled();
    fireEvent.click(submit);
    expect(adapter.create).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole("form", { name: "Reply form" })).toBeNull());
  });

  it("provides a focusable toggle for expanded and collapsed replies", async () => {
    const adapter = createFakeAdapter({
      listFirstRepliesBatch: vi
        .fn()
        .mockResolvedValue({ "root-1": { comments: [replyOne], page: 1, totalPages: 1 } }),
    });
    render(<ThreadSpool adapter={adapter} discussionId="post-1" sessionKey={null} />);
    await screen.findByText("First reply");
    const hide = screen.getByRole("button", { name: "Hide 2 replies" });
    hide.focus();
    expect(hide).toHaveFocus();
    expect(hide).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(hide);
    const show = screen.getByRole("button", { name: "View 2 replies" });
    expect(show).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("First reply")).toBeNull();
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
        list: vi.fn().mockImplementation(({ page }) =>
          Promise.resolve({
            comments:
              page === 1 ? [{ ...rootComment, directReplyCount: 0 }] : deleted ? [] : [last],
            page,
            totalPages: deleted ? 1 : lastPage,
          }),
        ),
        getViewerCommentPolicy: vi
          .fn()
          .mockResolvedValue({ identity: null, canModerate: true, editWindowSeconds: 3600 }),
        delete: vi.fn().mockImplementation(async () => {
          deleted = true;
        }),
      });
      render(<ThreadSpool adapter={adapter} discussionId="post-1" sessionKey={null} />);
      await screen.findByText("Root comment");
      fireEvent.click(screen.getByRole("button", { name: String(lastPage) }));
      await screen.findByText("Last comment");
      fireEvent.click(await screen.findByRole("button", { name: "Delete" }));

      await screen.findByText("Root comment");
      expect(screen.queryByText(/No comments yet/)).toBeNull();
      expect(screen.getByRole("button", { name: "1" })).toHaveAttribute("aria-current", "page");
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
      <ThreadSpool adapter={adapter} discussionId="post-1" sessionKey={null} />,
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
        sessionKey="signed-in"
        viewer={{ displayName: "Signed In" }}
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
  const adapter = createFakeAdapter({ create: vi.fn().mockResolvedValue(replyOne) });
  render(<ThreadSpool adapter={adapter} discussionId="post-1" sessionKey={null} />);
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
  await screen.findByText("Posted!");
  expect(main.getByRole("textbox", { name: "Comment text" })).toHaveValue("Main work in progress");
  expect(main.getByRole("textbox", { name: "Name" })).toHaveValue("Main guest");
});
