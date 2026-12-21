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
import { afterEach, expect, it, vi } from "vitest";
import { ThreadSpool, ThreadSpoolProvider } from "@/index";
import type { ReplySlice, ThreadSpoolAdapter } from "@/core/types";
import { ThreadSpoolError } from "@/core/errors";
import { CacheTestProvider } from "./helpers/cache";
import { DiscussionProvider } from "@/react/client/context/DiscussionContext";
import { useReplies } from "@/react/client/hooks/useReplies";
import { threadSpoolKeys } from "@/react/client/queries";
import { deferred, lifecycleAdapter } from "./helpers/lifecycle";
import { commentNode, replyOne, replyTwo } from "./fixtures/comments";

afterEach(() => vi.useRealTimers());

vi.setConfig({ testTimeout: 15000 });

const preview: ReplySlice = { items: [commentNode(replyOne)], continuation: "more" };

const full: ReplySlice = {
  items: [commentNode(replyOne), commentNode(replyTwo)],
  continuation: null,
};

const discussion = (discussionId: string) => ({
  discussionId,
});

function hookWrapper(adapter: ThreadSpoolAdapter, client: QueryClient) {
  return ({ children }: { children: ReactNode }) => (
    <CacheTestProvider
      adapter={adapter}
      queryClient={client}
      session={{ sessionKey: null, user: null }}
    >
      <DiscussionProvider value={discussion("A")}>{children}</DiscussionProvider>
    </CacheTestProvider>
  );
}

const useTestReplies = () =>
  useReplies({ parentId: "root-1", preview, directReplyCount: 2, active: true });

function pair(adapter: ThreadSpoolAdapter, id = "A") {
  return (
    <ThreadSpoolProvider
      adapter={adapter}
      session={{ sessionKey: null, user: null }}
      config={{ allowAnonymous: true }}
    >
      <ThreadSpool key="moving" discussionId={id} />
      <ThreadSpool key="staying" discussionId="A" />
    </ThreadSpoolProvider>
  );
}

it("keeps same-ID input/actions/navigation independent and cached reveals local across A→B→A", async () => {
  const adapter = lifecycleAdapter();
  const { container, rerender } = render(pair(adapter));

  await waitFor(() => expect(screen.getAllByText("A newest 1")).toHaveLength(2));

  let sections = container.querySelectorAll("section");
  let first = within(sections[0]);
  let second = within(sections[1]);

  fireEvent.change(first.getByRole("textbox", { name: "Comment text" }), {
    target: { value: "only first" },
  });
  fireEvent.click(first.getAllByRole("button", { name: "Reply" })[0]);
  expect(second.queryByRole("form", { name: "Reply form" })).toBeNull();
  expect(second.getByRole("textbox", { name: "Comment text" })).toHaveValue("");

  fireEvent.click(second.getByRole("button", { name: "Load more replies" }));
  await second.findByText("Second reply");
  expect(first.queryByText("Second reply")).toBeNull();

  rerender(pair(adapter, "B"));
  await within(container.querySelectorAll("section")[0]).findByText("B newest 1");
  rerender(pair(adapter));
  sections = container.querySelectorAll("section");
  first = within(sections[0]);
  second = within(sections[1]);

  await first.findByText("A newest 1");
  expect(first.queryByText("Second reply")).toBeNull();
  expect(second.getByText("Second reply")).toBeVisible();

  fireEvent.click(first.getByRole("button", { name: "Load more replies" }));
  await first.findByText("Second reply");
  expect(adapter.getReplies).toHaveBeenCalledOnce();

  fireEvent.click(first.getByRole("button", { name: "Hide 2 replies" }));
  expect(first.getByText("Second reply")).not.toBeVisible();

  fireEvent.click(first.getByRole("button", { name: "View 2 replies" }));
  expect(first.getByText("Second reply")).toBeVisible();
});

it("retains inactive collections for five minutes after the final observer leaves", async () => {
  const adapter = lifecycleAdapter();
  const client = new QueryClient();
  const { result, unmount } = renderHook(useTestReplies, { wrapper: hookWrapper(adapter, client) });

  await act(() => result.current.reveal());
  vi.useFakeTimers();
  unmount();
  await act(() => vi.advanceTimersByTimeAsync(299999));
  expect(client.getQueryData(threadSpoolKeys.replyPages("A", "root-1", 15))).toBeDefined();

  await act(() => vi.advanceTimersByTimeAsync(1));
  expect(client.getQueryData(threadSpoolKeys.replyPages("A", "root-1", 15))).toBeUndefined();

  client.clear();
});

it("does not schedule reads when an active collection ages beyond retention", async () => {
  const adapter = lifecycleAdapter();
  const client = new QueryClient();
  const { result, unmount } = renderHook(useTestReplies, { wrapper: hookWrapper(adapter, client) });

  await act(() => result.current.reveal());
  expect(result.current.items).toHaveLength(2);

  vi.useFakeTimers();
  await act(() => vi.advanceTimersByTimeAsync(300001));
  expect(result.current.items).toHaveLength(2);
  expect(adapter.getReplies).toHaveBeenCalledOnce();

  unmount();
  client.clear();
});

it("reopens an expired Activity collection from its start without reconstructing further slices", async () => {
  const adapter = lifecycleAdapter({
    getReplies: vi
      .fn()
      .mockImplementation(async ({ continuation }) =>
        continuation ? { items: [commentNode(replyTwo)], continuation: null } : preview,
      ),
  });

  const client = new QueryClient();
  let mode: "visible" | "hidden" = "visible";

  const wrapper = ({ children }: { children: ReactNode }) => (
    <CacheTestProvider
      adapter={adapter}
      queryClient={client}
      session={{ sessionKey: null, user: null }}
      config={{ allowAnonymous: true, replyFetchSize: 1 }}
    >
      <DiscussionProvider value={discussion("A")}>
        <Activity mode={mode}>{children}</Activity>
      </DiscussionProvider>
    </CacheTestProvider>
  );

  const { result, rerender, unmount } = renderHook(useTestReplies, { wrapper });
  await act(() => result.current.reveal());
  await act(() => result.current.reveal());
  expect(result.current.items).toHaveLength(2);

  vi.useFakeTimers();
  mode = "hidden";
  rerender();
  await act(() => vi.advanceTimersByTimeAsync(300001));
  expect(client.getQueryData(threadSpoolKeys.replyPages("A", "root-1", 1))).toBeUndefined();

  mode = "visible";
  rerender();
  await act(() => vi.advanceTimersByTimeAsync(1));
  expect(result.current.items).toHaveLength(1);
  expect(adapter.getReplies).toHaveBeenCalledTimes(3);
  expect(vi.mocked(adapter.getReplies).mock.calls.at(-1)?.[0].continuation).toBeUndefined();

  unmount();
  client.clear();
});

it("clears obsolete failure after a sibling supplies coverage without revealing its suffix", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});

  const adapter = lifecycleAdapter({
    getReplies: vi
      .fn()
      .mockRejectedValueOnce(new ThreadSpoolError("forbidden"))
      .mockResolvedValue(full),
  });

  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const { result, unmount } = renderHook(
    () => ({ first: useTestReplies(), second: useTestReplies() }),
    { wrapper: hookWrapper(adapter, client) },
  );

  await act(() => result.current.first.reveal());
  expect(adapter.getReplies).toHaveBeenCalledOnce();
  expect(result.current.first.hasError).toBe(true);

  await act(() => result.current.second.reveal());
  await waitFor(() => expect(result.current.first.hasError).toBe(false));
  expect(result.current.first.items).toHaveLength(1);
  expect(result.current.second.items).toHaveLength(2);

  await act(() => result.current.first.reveal());
  expect(result.current.first.items).toHaveLength(2);
  expect(adapter.getReplies).toHaveBeenCalledTimes(2);

  unmount();
  client.clear();
});

it("keeps loaded content through a failed background reply refresh and retries the branch", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});

  const adapter = lifecycleAdapter({
    getReplies: vi
      .fn()
      .mockResolvedValueOnce(full)
      .mockRejectedValueOnce(new ThreadSpoolError("forbidden"))
      .mockResolvedValue(full),
  });

  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const { result, unmount } = renderHook(useTestReplies, { wrapper: hookWrapper(adapter, client) });

  await act(() => result.current.reveal());
  await act(() => client.invalidateQueries({ queryKey: threadSpoolKeys.comments("A") }));
  await waitFor(() => expect(result.current.hasError).toBe(true));
  expect(result.current.items).toHaveLength(2);

  await act(() => result.current.retry());
  await waitFor(() => expect(result.current.hasError).toBe(false));
  expect(result.current.items).toHaveLength(2);

  unmount();
  client.clear();
});

it("shares compatible pending expansion without cancelling another observer's request", async () => {
  const pending = deferred<ReplySlice>();
  const adapter = lifecycleAdapter({ getReplies: vi.fn().mockReturnValue(pending.promise) });
  const client = new QueryClient();
  const a = renderHook(useTestReplies, { wrapper: hookWrapper(adapter, client) });
  const b = renderHook(useTestReplies, { wrapper: hookWrapper(adapter, client) });
  let one: Promise<void> | undefined;
  let two: Promise<void> | undefined;

  act(() => {
    one = a.result.current.reveal();
    two = b.result.current.reveal();
  });

  a.unmount();

  await act(async () => {
    pending.resolve(full);
    await Promise.all([one, two]);
  });

  expect(b.result.current.items).toHaveLength(2);
  expect(adapter.getReplies).toHaveBeenCalledOnce();

  b.unmount();
  client.clear();
});
