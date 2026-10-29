import { QueryClient } from "@tanstack/react-query";
import { act, fireEvent, render, renderHook, screen, waitFor, within } from "@testing-library/react";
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
  return <ThreadSpoolProvider adapter={adapter} sessionKey={null} config={{ allowAnonymous: true, repliesPerPage: 1 }}>
    <ThreadSpool key="first" discussionId={id} /><ThreadSpool key="second" discussionId="A" />
  </ThreadSpoolProvider>;
}
function hookWrapper(adapter: ThreadSpoolAdapter, client: QueryClient) {
  return ({ children }: { children: ReactNode }) => <CacheTestProvider adapter={adapter} queryClient={client} sessionKey={null}>
    <ReplyBatcherProvider discussionId="A">{children}</ReplyBatcherProvider>
  </CacheTestProvider>;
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
    fireEvent.change(first.getByRole("textbox", { name: "Comment text" }), { target: { value: "Only first input" } });
    fireEvent.click(first.getByRole("button", { name: "Reply" }));
    expect(second.queryByRole("form", { name: "Reply form" })).toBeNull();
    expect(second.getByRole("textbox", { name: "Comment text" })).toHaveValue("");
    fireEvent.click(first.getByRole("button", { name: "Oldest" }));
    await first.findByText("A oldest 1");
    expect(second.getByRole("button", { name: "Newest" })).toHaveAttribute("aria-pressed", "true");
    expect(first.getByRole("textbox", { name: "Comment text" })).toHaveValue("Only first input");
  });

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
    expect(vi.mocked(adapter.list).mock.calls.filter(([input]) => input.parentId)).toHaveLength(before);
    expect(second.queryByRole("button", { name: "Load more replies.." })).toBeNull();
    fireEvent.click(first.getByRole("button", { name: "Hide 2 replies" }));
    fireEvent.click(first.getByRole("button", { name: "View 2 replies" }));
    expect(first.getByText("Second reply")).toBeInTheDocument();
  });

  it.each(["success", "retry"])("restores revealed reply pages after Activity collects the final observer's cache (%s)", async outcome => {
    const report = vi.spyOn(console, "error").mockImplementation(() => {});
    const adapter = lifecycleAdapter({
      list: vi.fn().mockImplementation(async ({ page }) => ({ comments: [replyTwo], page, totalPages: 3 })),
      listFirstRepliesBatch: vi.fn().mockResolvedValue({ "root-1": { comments: [replyOne], page: 1, totalPages: 3 } }),
    });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    let mode: "visible" | "hidden" = "visible";
    const wrapper = ({ children }: { children: ReactNode }) => <CacheTestProvider adapter={adapter} queryClient={client} sessionKey={null}>
      <ReplyBatcherProvider discussionId="A"><Activity mode={mode}>{children}</Activity></ReplyBatcherProvider>
    </CacheTestProvider>;
    const { result, rerender, unmount } = renderHook(() => useInfiniteReplies("A", "root-1", true, 1, 3), { wrapper });
    try {
      await waitFor(() => expect(result.current.visibleReplies).toHaveLength(1));
      await act(async () => { await result.current.loadMoreReplies(); });
      expect(result.current.visibleReplies).toHaveLength(2);
      mode = "hidden";
      rerender();
      await waitFor(() => expect(client.getQueryData(["replies", "A", "root-1", 1])).toBeUndefined());
      if (outcome === "retry") vi.mocked(adapter.list).mockRejectedValueOnce(new OperationError("forbidden"));
      mode = "visible";
      rerender();
      if (outcome === "retry") {
        await waitFor(() => expect(result.current.hasReplyError).toBe(true));
        await act(async () => { await result.current.retryReplies(); });
      }
      await waitFor(() => expect(result.current.visibleReplies).toHaveLength(2));
      expect(result.current.hasReplyError).toBe(false);
      await act(async () => { await result.current.loadMoreReplies(); });
      expect(result.current.visibleReplies).toHaveLength(3);
      expect(vi.mocked(adapter.list).mock.calls.map(([input]) => input.page)).toEqual(outcome === "retry" ? [2, 2, 2, 3] : [2, 2, 3]);
    } finally { unmount(); client.clear(); report.mockRestore(); }
  });

  it("clears obsolete local failure when a sibling loads the missing page without revealing it", async () => {
    const report = vi.spyOn(console, "error").mockImplementation(() => {});
    const adapter = lifecycleAdapter({ list: vi.fn().mockRejectedValueOnce(new OperationError("forbidden")).mockResolvedValue({ comments: [replyTwo], page: 2, totalPages: 2 }) });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result, unmount } = renderHook(() => ({ first: useInfiniteReplies("A", "root-1", true, 1, 2), second: useInfiniteReplies("A", "root-1", true, 1, 2) }), { wrapper: hookWrapper(adapter, client) });
    try {
      await waitFor(() => expect(result.current.first.visibleReplies).toHaveLength(1));
      await act(async () => { await result.current.first.loadMoreReplies(); });
      expect(result.current.first.hasReplyError).toBe(true);
      await act(async () => { await result.current.second.loadMoreReplies(); });
      expect(result.current.first.hasReplyError).toBe(false);
      expect(result.current.first.visibleReplies).toHaveLength(1);
      expect(result.current.first.hasMoreVisibleReplies).toBe(true);
      await act(async () => { await result.current.first.loadMoreReplies(); });
      expect(result.current.first.visibleReplies).toHaveLength(2);
      expect(adapter.list).toHaveBeenCalledTimes(2);
    } finally { unmount(); client.clear(); report.mockRestore(); }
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
    expect(vi.mocked(adapter.list).mock.calls.filter(([input]) => input.parentId)).toHaveLength(before);
  });

  it("keeps failed Load more feedback local and retries without discarding visible replies", async () => {
    const report = vi.spyOn(console, "error").mockImplementation(() => {});
    const adapter = lifecycleAdapter();
    const list = adapter.list;
    let failed = true;
    adapter.list = vi.fn().mockImplementation(input => input.parentId && failed ? Promise.reject(new OperationError("forbidden")) : list(input));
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
    } finally { report.mockRestore(); }
  });

  it("shares one compatible pending next-page read between two local Load more actions", async () => {
    const next = deferred<CommentPage>();
    const adapter = lifecycleAdapter();
    const list = adapter.list;
    adapter.list = vi.fn().mockImplementation(input => input.parentId ? next.promise : list(input));
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result, unmount } = renderHook(() => ({ first: useInfiniteReplies("A", "root-1", true, 1, 2), second: useInfiniteReplies("A", "root-1", true, 1, 2) }), { wrapper: hookWrapper(adapter, client) });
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
      await act(async () => { next.resolve({ comments: [replyTwo], page: 2, totalPages: 2 }); await Promise.all([first, second]); });
      expect(result.current.first.visibleReplies).toHaveLength(2);
      expect(result.current.second.visibleReplies).toHaveLength(2);
      expect(vi.mocked(adapter.list).mock.calls.filter(([input]) => input.parentId)).toHaveLength(1);
    } finally { unmount(); client.clear(); }
  });

  it("separates different reply limits within one batch window", async () => {
    const adapter = lifecycleAdapter({ listFirstRepliesBatch: vi.fn().mockResolvedValue({ "root-1": { comments: [replyOne, replyTwo], page: 1, totalPages: 1 } }) });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result, unmount } = renderHook(() => ({ small: useInfiniteReplies("A", "root-1", true, 1, 2), large: useInfiniteReplies("A", "root-1", true, 2, 2) }), { wrapper: hookWrapper(adapter, client) });
    await waitFor(() => expect(result.current.small.visibleReplies).toHaveLength(1));
    expect(result.current.large.visibleReplies).toHaveLength(2);
    expect(client.getQueryData(["replies", "A", "root-1", 1])).toBeDefined();
    expect(client.getQueryData(["replies", "A", "root-1", 2])).toBeDefined();
    expect(adapter.listFirstRepliesBatch).toHaveBeenCalledOnce();
    unmount(); client.clear();
  });

  it("confirms page coverage when Load more joins an ongoing refresh", async () => {
    const refresh = deferred<Record<string, CommentPage>>();
    const next = deferred<CommentPage>();
    const adapter = lifecycleAdapter({ listFirstRepliesBatch: vi.fn().mockReturnValue(refresh.promise), list: vi.fn().mockReturnValue(next.promise) });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    client.setQueryData(["replies", "A", "root-1", 1], { pages: [{ comments: [replyOne], page: 1, totalPages: 2 }], pageParams: [1] });
    const { result, unmount } = renderHook(() => useInfiniteReplies("A", "root-1", true, 1, 2), { wrapper: hookWrapper(adapter, client) });
    await waitFor(() => expect(result.current.visibleReplies).toHaveLength(1));
    let more: Promise<void> | undefined;
    act(() => {
      void client.refetchQueries({ queryKey: ["replies", "A", "root-1", 1] });
      more = result.current.loadMoreReplies();
    });
    await act(async () => { refresh.resolve({ "root-1": { comments: [replyOne], page: 1, totalPages: 2 } }); });
    await waitFor(() => expect(adapter.list).toHaveBeenCalledWith(expect.objectContaining({ page: 2, parentId: "root-1" })));
    expect(result.current.visibleReplies).toHaveLength(1);
    await act(async () => { next.resolve({ comments: [replyTwo], page: 2, totalPages: 2 }); await more; });
    expect(result.current.visibleReplies).toHaveLength(2);
    unmount(); client.clear();
  });

  it("does not continue an old Load more against a replacement hook query", async () => {
    const refresh = deferred<Record<string, CommentPage>>();
    const first = { comments: [replyOne], page: 1, totalPages: 2 };
    const bFirst = { ...first, comments: [{ ...replyOne, comment: { ...replyOne.comment, body: { source: { value: "B first", mimeType: "text/plain" } } } }] };
    const adapter = lifecycleAdapter({ listFirstRepliesBatch: vi.fn().mockReturnValue(refresh.promise), list: vi.fn().mockResolvedValue({ comments: [replyTwo], page: 2, totalPages: 2 }) });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    client.setQueryData(["replies", "A", "root-1", 1], { pages: [first], pageParams: [1] });
    client.setQueryData(["replies", "B", "root-1", 1], { pages: [bFirst], pageParams: [1] });
    const { result, rerender, unmount } = renderHook(({ id }) => ({ moving: useInfiniteReplies(id, "root-1", true, 1, 2), staying: useInfiniteReplies("A", "root-1", true, 1, 2) }), { wrapper: hookWrapper(adapter, client), initialProps: { id: "A" } });
    let more: Promise<void> | undefined;
    act(() => {
      void client.refetchQueries({ queryKey: ["replies", "A", "root-1", 1] });
      more = result.current.moving.loadMoreReplies();
    });
    rerender({ id: "B" });
    await waitFor(() => expect(result.current.moving.visibleReplies[0]?.comment.body.source.value).toBe("B first"));
    await act(async () => { refresh.resolve({ "root-1": first }); await more; });
    expect(adapter.list).not.toHaveBeenCalled();
    expect(result.current.moving.visibleReplies).toHaveLength(1);
    expect(result.current.staying.visibleReplies).toHaveLength(1);
    unmount(); client.clear();
  });


  it("clears a failed Load more after shared refresh confirms the sequence ended", async () => {
    const report = vi.spyOn(console, "error").mockImplementation(() => {});
    const first = { comments: [replyOne], page: 1, totalPages: 2 };
    const adapter = lifecycleAdapter({ list: vi.fn().mockRejectedValue(new OperationError("forbidden")) });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    client.setQueryData(["replies", "A", "root-1", 1], { pages: [first], pageParams: [1] });
    const { result, unmount } = renderHook(() => useInfiniteReplies("A", "root-1", true, 1), { wrapper: hookWrapper(adapter, client) });
    try {
      await act(async () => { await result.current.loadMoreReplies(); });
      expect(result.current.hasReplyError).toBe(true);
      act(() => { client.setQueryData(["replies", "A", "root-1", 1], { pages: [{ ...first, totalPages: 1 }], pageParams: [1] }); });
      await act(async () => { await result.current.retryReplies(); });
      expect(result.current.hasReplyError).toBe(false);
      expect(result.current.hasMoreVisibleReplies).toBe(false);
      expect(result.current.visibleReplies).toHaveLength(1);
      expect(adapter.list).toHaveBeenCalledOnce();
    } finally { unmount(); client.clear(); report.mockRestore(); }
  });

});
