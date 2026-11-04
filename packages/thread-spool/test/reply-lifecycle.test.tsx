import { QueryClient } from "@tanstack/react-query";
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { Activity, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { ThreadSpool, ThreadSpoolProvider } from "@/index";
import type { CommentPage, ThreadSpoolAdapter } from "@/core/types";
import { OperationError } from "@/core/errors";
import { CacheTestProvider } from "./helpers/cache";
import { ReplyBatcherProvider } from "@/react/client/context/ReplyBatcherContext";
import { useInfiniteReplies } from "@/react/client/hooks/useCommentsQuery";
import { deferred, lifecycleAdapter } from "./helpers/lifecycle";
import { replyOne, replyTwo } from "./fixtures/comments";

function pair(adapter: ThreadSpoolAdapter, id = "A") {
  return (
    <ThreadSpoolProvider
      adapter={adapter}
      sessionKey={null}
      config={{ allowAnonymous: true, repliesPerPage: 1 }}
    >
      <ThreadSpool key="first" discussionId={id} />
      <ThreadSpool key="second" discussionId="A" />
    </ThreadSpoolProvider>
  );
}
function hookWrapper(adapter: ThreadSpoolAdapter, client: QueryClient) {
  return ({ children }: { children: ReactNode }) => (
    <CacheTestProvider adapter={adapter} queryClient={client} sessionKey={null}>
      <ReplyBatcherProvider discussionId="A">{children}</ReplyBatcherProvider>
    </CacheTestProvider>
  );
}

describe("local reply visibility over shared data", () => {
  it("keeps same-ID inputs, actions and navigation independent", async () => {
    const adapter = lifecycleAdapter({}, 0);
    const { container } = render(pair(adapter));
    const sections = container.querySelectorAll("section");
    const first = within(sections[0]);
    const second = within(sections[1]);
    await first.findByText("A newest 1");
    await second.findByText("A newest 1");
    fireEvent.change(first.getByRole("textbox", { name: "Comment text" }), {
      target: { value: "Only first input" },
    });
    fireEvent.click(first.getByRole("button", { name: "Reply" }));
    expect(second.queryByRole("form", { name: "Reply form" })).toBeNull();
    expect(second.getByRole("textbox", { name: "Comment text" })).toHaveValue("");
    fireEvent.click(first.getByRole("button", { name: "Oldest" }));
    await first.findByText("A oldest 1");
    expect(second.getByRole("button", { name: "Newest" })).toHaveAttribute("aria-pressed", "true");
    expect(first.getByRole("textbox", { name: "Comment text" })).toHaveValue("Only first input");
  }, 15000);

  it("reveals shared cached pages only on local intent and retains depth through collapse", async () => {
    const adapter = lifecycleAdapter();
    const { container } = render(pair(adapter));
    await waitFor(() => expect(screen.getAllByText("A First reply")).toHaveLength(2));
    const sections = container.querySelectorAll("section");
    const first = within(sections[0]);
    const second = within(sections[1]);
    fireEvent.click(first.getByRole("button", { name: "Load more replies.." }));
    await first.findByText("Second reply");
    expect(second.queryByText("Second reply")).toBeNull();
    const before = vi.mocked(adapter.list).mock.calls.filter(([input]) => input.parentId).length;
    fireEvent.click(second.getByRole("button", { name: "Load more replies.." }));
    await second.findByText("Second reply");
    expect(vi.mocked(adapter.list).mock.calls.filter(([input]) => input.parentId)).toHaveLength(
      before,
    );
    expect(second.queryByRole("button", { name: "Load more replies.." })).toBeNull();
    fireEvent.click(first.getByRole("button", { name: "Hide 2 replies" }));
    fireEvent.click(first.getByRole("button", { name: "View 2 replies" }));
    expect(first.getByText("Second reply")).toBeInTheDocument();
  });

  it("retains inactive reply data for five minutes after the final observer leaves", async () => {
    const adapter = lifecycleAdapter();
    const client = new QueryClient();
    const { result, unmount } = renderHook(() => useInfiniteReplies("A", "root-1", true, 1, 2), {
      wrapper: hookWrapper(adapter, client),
    });
    try {
      await waitFor(() => expect(result.current.visibleReplies).toHaveLength(1));
      vi.useFakeTimers();
      unmount();
      await act(async () => {
        await vi.advanceTimersByTimeAsync(299999);
      });
      expect(client.getQueryData(["replies", "A", "root-1", 1])).toBeDefined();
      await act(async () => {
        await vi.advanceTimersByTimeAsync(1);
      });
      expect(client.getQueryData(["replies", "A", "root-1", 1])).toBeUndefined();
    } finally {
      unmount();
      client.clear();
      vi.useRealTimers();
    }
  });

  it("keeps two actively revealed pages without fetching when five minutes pass", async () => {
    const adapter = lifecycleAdapter();
    const client = new QueryClient();
    const { result, unmount } = renderHook(() => useInfiniteReplies("A", "root-1", true, 1, 2), {
      wrapper: hookWrapper(adapter, client),
    });
    try {
      await waitFor(() => expect(result.current.visibleReplies).toHaveLength(1));
      await act(async () => {
        await result.current.loadMoreReplies();
      });
      const reads = vi.mocked(adapter.list).mock.calls.length;
      const batches = vi.mocked(adapter.listFirstRepliesBatch).mock.calls.length;
      vi.useFakeTimers();
      await act(async () => {
        await vi.advanceTimersByTimeAsync(300001);
      });
      expect(result.current.visibleReplies).toHaveLength(2);
      expect(adapter.list).toHaveBeenCalledTimes(reads);
      expect(adapter.listFirstRepliesBatch).toHaveBeenCalledTimes(batches);
    } finally {
      unmount();
      client.clear();
      vi.useRealTimers();
    }
  });

  it("fetches only page one when host Activity reopens after cache expiry", async () => {
    const adapter = lifecycleAdapter();
    const client = new QueryClient();
    let mode: "visible" | "hidden" = "visible";
    const wrapper = ({ children }: { children: ReactNode }) => (
      <CacheTestProvider adapter={adapter} queryClient={client} sessionKey={null}>
        <ReplyBatcherProvider discussionId="A">
          <Activity mode={mode}>{children}</Activity>
        </ReplyBatcherProvider>
      </CacheTestProvider>
    );
    const { result, rerender, unmount } = renderHook(
      () => useInfiniteReplies("A", "root-1", true, 1, 2),
      { wrapper },
    );
    try {
      await waitFor(() => expect(result.current.visibleReplies).toHaveLength(1));
      await act(async () => {
        await result.current.loadMoreReplies();
      });
      expect(result.current.visibleReplies).toHaveLength(2);
      vi.useFakeTimers();
      mode = "hidden";
      rerender();
      await act(async () => {
        await vi.advanceTimersByTimeAsync(300001);
      });
      expect(client.getQueryData(["replies", "A", "root-1", 1])).toBeUndefined();
      mode = "visible";
      rerender();
      await act(async () => {
        await vi.advanceTimersByTimeAsync(100);
      });
      expect(result.current.visibleReplies).toHaveLength(1);
      expect(adapter.listFirstRepliesBatch).toHaveBeenCalledTimes(2);
      expect(vi.mocked(adapter.list).mock.calls.map(([input]) => input.page)).toEqual([2]);
    } finally {
      unmount();
      client.clear();
      vi.useRealTimers();
    }
  });

  it("starts a fresh local instance at one page and reveals retained page two on explicit intent", async () => {
    const adapter = lifecycleAdapter();
    const client = new QueryClient();
    let instance = "first";
    let mounted = true;
    const wrapper = ({ children }: { children: ReactNode }) => (
      <CacheTestProvider adapter={adapter} queryClient={client} sessionKey={null}>
        <ReplyBatcherProvider discussionId="A">
          {mounted && <div key={instance}>{children}</div>}
        </ReplyBatcherProvider>
      </CacheTestProvider>
    );
    const { result, rerender, unmount } = renderHook(
      () => useInfiniteReplies("A", "root-1", true, 1, 2),
      { wrapper },
    );
    try {
      await waitFor(() => expect(result.current.visibleReplies).toHaveLength(1));
      await act(async () => {
        await result.current.loadMoreReplies();
      });
      expect(result.current.visibleReplies).toHaveLength(2);
      vi.useFakeTimers();
      mounted = false;
      rerender();
      await act(async () => {
        await vi.advanceTimersByTimeAsync(1000);
      });
      instance = "second";
      mounted = true;
      rerender();
      expect(result.current.visibleReplies).toHaveLength(1);
      await act(async () => {
        await result.current.loadMoreReplies();
      });
      expect(result.current.visibleReplies).toHaveLength(2);
      expect(adapter.list).toHaveBeenCalledOnce();
      expect(adapter.listFirstRepliesBatch).toHaveBeenCalledOnce();
    } finally {
      unmount();
      client.clear();
      vi.useRealTimers();
    }
  });

  it("clears obsolete local failure when a sibling loads the missing page without revealing it", async () => {
    const report = vi.spyOn(console, "error").mockImplementation(() => {});
    const adapter = lifecycleAdapter({
      list: vi
        .fn()
        .mockRejectedValueOnce(new OperationError("forbidden"))
        .mockResolvedValue({ comments: [replyTwo], page: 2, totalPages: 2 }),
    });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result, unmount } = renderHook(
      () => ({
        first: useInfiniteReplies("A", "root-1", true, 1, 2),
        second: useInfiniteReplies("A", "root-1", true, 1, 2),
      }),
      { wrapper: hookWrapper(adapter, client) },
    );
    try {
      await waitFor(() => expect(result.current.first.visibleReplies).toHaveLength(1));
      await act(async () => {
        await result.current.first.loadMoreReplies();
      });
      expect(result.current.first.hasReplyError).toBe(true);
      await act(async () => {
        await result.current.second.loadMoreReplies();
      });
      expect(result.current.first.hasReplyError).toBe(false);
      expect(result.current.first.visibleReplies).toHaveLength(1);
      expect(result.current.first.hasMoreVisibleReplies).toBe(true);
      await act(async () => {
        await result.current.first.loadMoreReplies();
      });
      expect(result.current.first.visibleReplies).toHaveLength(2);
      expect(adapter.list).toHaveBeenCalledTimes(2);
    } finally {
      unmount();
      client.clear();
      report.mockRestore();
    }
  });

  it("returns to A at one visible page without discarding another A's cached pages", async () => {
    const adapter = lifecycleAdapter();
    const { container, rerender } = render(pair(adapter));
    await waitFor(() => expect(screen.getAllByText("A First reply")).toHaveLength(2));
    let sections = container.querySelectorAll("section");
    fireEvent.click(within(sections[1]).getByRole("button", { name: "Load more replies.." }));
    await within(sections[1]).findByText("Second reply");
    rerender(pair(adapter, "B"));
    await within(container.querySelectorAll("section")[0]).findByText("B newest 1");
    rerender(pair(adapter));
    sections = container.querySelectorAll("section");
    const first = within(sections[0]);
    await first.findByText("A newest 1");
    expect(first.queryByText("Second reply")).toBeNull();
    expect(within(sections[1]).getByText("Second reply")).toBeInTheDocument();
    const before = vi.mocked(adapter.list).mock.calls.filter(([input]) => input.parentId).length;
    fireEvent.click(first.getByRole("button", { name: "Load more replies.." }));
    await first.findByText("Second reply");
    expect(vi.mocked(adapter.list).mock.calls.filter(([input]) => input.parentId)).toHaveLength(
      before,
    );
  });

  it("keeps failed Load more feedback local and retries without discarding visible replies", async () => {
    const report = vi.spyOn(console, "error").mockImplementation(() => {});
    const adapter = lifecycleAdapter();
    const list = adapter.list;
    let failed = true;
    adapter.list = vi
      .fn()
      .mockImplementation((input) =>
        input.parentId && failed ? Promise.reject(new OperationError("forbidden")) : list(input),
      );
    try {
      const { container } = render(pair(adapter));
      await waitFor(() => expect(screen.getAllByText("A First reply")).toHaveLength(2));
      const sections = container.querySelectorAll("section");
      const first = within(sections[0]);
      const second = within(sections[1]);
      fireEvent.click(first.getByRole("button", { name: "Load more replies.." }));
      const retry = await first.findByRole("button", { name: "Try again" });
      expect(first.getByText("A First reply")).toBeInTheDocument();
      expect(second.queryByRole("alert")).toBeNull();
      expect(second.queryByRole("button", { name: "Try again" })).toBeNull();
      failed = false;
      fireEvent.click(retry);
      await first.findByText("Second reply");
      expect(first.getAllByText("A First reply")).toHaveLength(1);
      expect(first.getAllByText("Second reply")).toHaveLength(1);
      expect(second.queryByText("Second reply")).toBeNull();
    } finally {
      report.mockRestore();
    }
  });

  it("shares one compatible pending next-page read between two local Load more actions", async () => {
    const next = deferred<CommentPage>();
    const adapter = lifecycleAdapter();
    const list = adapter.list;
    adapter.list = vi
      .fn()
      .mockImplementation((input) => (input.parentId ? next.promise : list(input)));
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result, unmount } = renderHook(
      () => ({
        first: useInfiniteReplies("A", "root-1", true, 1, 2),
        second: useInfiniteReplies("A", "root-1", true, 1, 2),
      }),
      { wrapper: hookWrapper(adapter, client) },
    );
    try {
      await waitFor(() => expect(result.current.first.visibleReplies).toHaveLength(1));
      let first: Promise<void> | undefined;
      let second: Promise<void> | undefined;
      act(() => {
        first = result.current.first.loadMoreReplies();
        second = result.current.second.loadMoreReplies();
      });
      expect(result.current.first.isLoadingMoreReplies).toBe(true);
      expect(result.current.second.isLoadingMoreReplies).toBe(true);
      await act(async () => {
        next.resolve({ comments: [replyTwo], page: 2, totalPages: 2 });
        await Promise.all([first, second]);
      });
      expect(result.current.first.visibleReplies).toHaveLength(2);
      expect(result.current.second.visibleReplies).toHaveLength(2);
      expect(vi.mocked(adapter.list).mock.calls.filter(([input]) => input.parentId)).toHaveLength(
        1,
      );
    } finally {
      unmount();
      client.clear();
    }
  });

  it("separates different reply limits within one batch window", async () => {
    const adapter = lifecycleAdapter({
      listFirstRepliesBatch: vi.fn().mockResolvedValue({
        "root-1": { comments: [replyOne, replyTwo], page: 1, totalPages: 1 },
      }),
    });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result, unmount } = renderHook(
      () => ({
        small: useInfiniteReplies("A", "root-1", true, 1, 2),
        large: useInfiniteReplies("A", "root-1", true, 2, 2),
      }),
      { wrapper: hookWrapper(adapter, client) },
    );
    await waitFor(() => expect(result.current.small.visibleReplies).toHaveLength(1));
    expect(result.current.large.visibleReplies).toHaveLength(2);
    expect(client.getQueryData(["replies", "A", "root-1", 1])).toBeDefined();
    expect(client.getQueryData(["replies", "A", "root-1", 2])).toBeDefined();
    expect(adapter.listFirstRepliesBatch).toHaveBeenCalledOnce();
    unmount();
    client.clear();
  });

  it("confirms page coverage when Load more joins an ongoing refresh", async () => {
    const refresh = deferred<Record<string, CommentPage>>();
    const next = deferred<CommentPage>();
    const adapter = lifecycleAdapter({
      listFirstRepliesBatch: vi.fn().mockReturnValue(refresh.promise),
      list: vi.fn().mockReturnValue(next.promise),
    });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    client.setQueryData(["replies", "A", "root-1", 1], {
      pages: [{ comments: [replyOne], page: 1, totalPages: 2 }],
      pageParams: [1],
    });
    const { result, unmount } = renderHook(() => useInfiniteReplies("A", "root-1", true, 1, 2), {
      wrapper: hookWrapper(adapter, client),
    });
    await waitFor(() => expect(result.current.visibleReplies).toHaveLength(1));
    let more: Promise<void> | undefined;
    act(() => {
      void client.refetchQueries({ queryKey: ["replies", "A", "root-1", 1] });
      more = result.current.loadMoreReplies();
    });
    await act(async () => {
      refresh.resolve({ "root-1": { comments: [replyOne], page: 1, totalPages: 2 } });
    });
    await waitFor(() =>
      expect(adapter.list).toHaveBeenCalledWith(
        expect.objectContaining({ page: 2, parentId: "root-1" }),
      ),
    );
    expect(result.current.visibleReplies).toHaveLength(1);
    await act(async () => {
      next.resolve({ comments: [replyTwo], page: 2, totalPages: 2 });
      await more;
    });
    expect(result.current.visibleReplies).toHaveLength(2);
    unmount();
    client.clear();
  });

  it.each(["page-size", "A -> B -> A"])(
    "does not continue an old Load more against a replacement hook query (%s)",
    async (replacement) => {
      const refresh = deferred<Record<string, CommentPage>>();
      const first = { comments: [replyOne], page: 1, totalPages: 2 };
      const bFirst = {
        ...first,
        comments: [
          {
            ...replyOne,
            comment: {
              ...replyOne.comment,
              body: { source: { value: "B first", mimeType: "text/plain" } },
            },
          },
        ],
      };
      const adapter = lifecycleAdapter({
        listFirstRepliesBatch: vi.fn().mockReturnValue(refresh.promise),
        list: vi.fn().mockResolvedValue({ comments: [replyTwo], page: 2, totalPages: 2 }),
      });
      const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
      client.setQueryData(["replies", "A", "root-1", 1], { pages: [first], pageParams: [1] });
      client.setQueryData(["replies", "B", "root-1", 2], { pages: [bFirst], pageParams: [1] });
      client.setQueryData(["replies", "A", "root-1", 2], { pages: [first], pageParams: [1] });
      const { result, rerender, unmount } = renderHook(
        ({ id, limit }) => ({
          moving: useInfiniteReplies(id, "root-1", true, limit, 2),
          staying: useInfiniteReplies("A", "root-1", true, 1, 2),
        }),
        { wrapper: hookWrapper(adapter, client), initialProps: { id: "A", limit: 1 } },
      );
      let more: Promise<void> | undefined;
      act(() => {
        void client.refetchQueries({ queryKey: ["replies", "A", "root-1", 1] });
        more = result.current.moving.loadMoreReplies();
      });
      if (replacement === "A -> B -> A") {
        rerender({ id: "B", limit: 2 });
        expect(result.current.moving.visibleReplies[0]?.comment.body.source.value).toBe("B first");
        rerender({ id: "A", limit: 1 });
      } else rerender({ id: "A", limit: 2 });
      await act(async () => {
        refresh.resolve({ "root-1": first });
        await more;
      });
      expect(adapter.list).not.toHaveBeenCalled();
      expect(result.current.moving.visibleReplies).toHaveLength(1);
      expect(result.current.staying.visibleReplies).toHaveLength(1);
      expect(result.current.moving.isLoadingMoreReplies).toBe(false);
      expect(result.current.moving.hasReplyError).toBe(false);
      unmount();
      client.clear();
    },
  );

  it("clears a failed Load more after shared refresh confirms the sequence ended", async () => {
    const report = vi.spyOn(console, "error").mockImplementation(() => {});
    const first = { comments: [replyOne], page: 1, totalPages: 2 };
    const adapter = lifecycleAdapter({
      list: vi.fn().mockRejectedValue(new OperationError("forbidden")),
    });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    client.setQueryData(["replies", "A", "root-1", 1], { pages: [first], pageParams: [1] });
    const { result, unmount } = renderHook(() => useInfiniteReplies("A", "root-1", true, 1), {
      wrapper: hookWrapper(adapter, client),
    });
    try {
      await act(async () => {
        await result.current.loadMoreReplies();
      });
      expect(result.current.hasReplyError).toBe(true);
      act(() => {
        client.setQueryData(["replies", "A", "root-1", 1], {
          pages: [{ ...first, totalPages: 1 }],
          pageParams: [1],
        });
      });
      await act(async () => {
        await result.current.retryReplies();
      });
      expect(result.current.hasReplyError).toBe(false);
      expect(result.current.hasMoreVisibleReplies).toBe(false);
      expect(result.current.visibleReplies).toHaveLength(1);
      expect(adapter.list).toHaveBeenCalledOnce();
    } finally {
      unmount();
      client.clear();
      report.mockRestore();
    }
  });
});
