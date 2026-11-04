import { it, expect, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient } from "@tanstack/react-query";
import { createTestFixture, fixtureReads } from "./helpers/fixture";
import { ThreadSpoolProvider } from "@/react/client/context/ThreadSpoolContext";
import { QueryClientProvider } from "@tanstack/react-query";
import { CommentActionProvider } from "@/react/client/context/CommentActionContext";
import { useReplies } from "@/react/client/hooks/useReplies";
import { ThreadSpoolError } from "@/core/errors";
import { invalidateDiscussionComments } from "@/react/client/queries";

vi.mock("@icouldbreathe/thread-spool", () => import("@/core/errors"));

async function setup(config = {}) {
  const runtime = createTestFixture();
  const { adapter } = runtime;

  const roots = await adapter.getRootComments({
    discussionId: "fixture",
    sortBy: "newest",
    page: 1,
    limit: 10,
    previewLimit: 3,
  });
  const preview = roots.items[0].replies;

  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } },
  });
  const wrapper = ({ children }) => (
    <ThreadSpoolProvider
      adapter={adapter}
      sessionKey={null}
      config={{ allowAnonymous: true, ...config }}
    >
      <QueryClientProvider client={client}>
        <CommentActionProvider value={{ discussionId: "fixture" }}>
          {children}
        </CommentActionProvider>
      </QueryClientProvider>
    </ThreadSpoolProvider>
  );

  const mount = (props = {}) =>
    renderHook(
      (p) =>
        useReplies({
          parentId: "fixture-root-1",
          preview,
          directReplyCount: 45,
          active: true,
          ...p,
        }),
      { wrapper, initialProps: props },
    );
  return { runtime, adapter, preview, client, mount };
}

const replyReads = (runtime) => fixtureReads(runtime, "getReplies");

it("shows previews without reads, starts at fifteen and reveals 3→8→13 locally", async () => {
  const { runtime, mount } = await setup();
  const hook = mount();
  expect(hook.result.current.items).toHaveLength(3);
  expect(replyReads(runtime)).toHaveLength(0);
  await act(() => hook.result.current.reveal());
  expect(hook.result.current.items).toHaveLength(8);
  expect(replyReads(runtime)).toMatchObject([{ limit: 15, continuation: undefined }]);
  await act(() => hook.result.current.reveal());
  expect(hook.result.current.items).toHaveLength(13);
  expect(replyReads(runtime)).toHaveLength(1);
});

it("retains a short incomplete preview fallback and pending retry target without chasing", async () => {
  const { runtime, mount } = await setup({ replyFetchSize: 2 });
  const hook = mount();
  await act(() => hook.result.current.reveal());
  expect(hook.result.current.items).toHaveLength(3);
  expect(replyReads(runtime)).toHaveLength(1);
  runtime.armFailure({ target: "getReplies", kind: "default" });
  await act(() => hook.result.current.reveal());
  expect(hook.result.current.items).toHaveLength(3);
  expect(hook.result.current.hasError).toBe(true);
  await act(() => hook.result.current.retry());
  expect(hook.result.current.items).toHaveLength(4);
  expect(replyReads(runtime)).toHaveLength(3);
});

it("uses completion rather than stale counts or short-slice length", async () => {
  const { runtime, mount } = await setup();
  const complete = mount({ preview: { items: [], continuation: null }, directReplyCount: 100 });
  expect(complete.result.current.hasMore).toBe(false);
  expect(replyReads(runtime)).toHaveLength(0);

  const short = mount({ directReplyCount: 0 });
  runtime.limitNextReply(0);

  await act(() => short.result.current.reveal());
  expect(short.result.current.items).toHaveLength(3);
  expect(short.result.current.hasMore).toBe(true);
  await act(() => short.result.current.reveal());
  expect(short.result.current.items).toHaveLength(8);
});

it("shares fetched data while retaining independent local reveal counts", async () => {
  const { runtime, mount } = await setup();
  const a = mount();
  const b = mount();

  await act(() => a.result.current.reveal());
  expect(a.result.current.items).toHaveLength(8);
  expect(b.result.current.items).toHaveLength(3);
  await act(() => b.result.current.reveal());
  expect(b.result.current.items).toHaveLength(8);
  expect(replyReads(runtime)).toHaveLength(1);
});

it("keeps preview content on start failure and retry does not add another reveal increment", async () => {
  const { runtime, mount } = await setup();
  const hook = mount();
  runtime.armFailure({ target: "getReplies", kind: "default" });
  await act(() => hook.result.current.reveal());
  expect(hook.result.current.items).toHaveLength(3);
  expect(hook.result.current.hasError).toBe(true);
  await act(() => hook.result.current.retry());
  expect(hook.result.current.items).toHaveLength(8);
});

it("refreshes three loaded slices sequentially and defers hidden collections", async () => {
  const { runtime, client, mount } = await setup({ replyRevealIncrement: 15 });
  const hook = mount();
  await act(() => hook.result.current.reveal());
  await act(() => hook.result.current.reveal());
  await act(() => hook.result.current.reveal());
  expect(hook.result.current.items).toHaveLength(45);
  runtime.clearJournal();
  await act(() => invalidateDiscussionComments(client, "fixture"));
  expect(replyReads(runtime)).toHaveLength(3);
  expect(hook.result.current.items).toHaveLength(45);
  hook.rerender({ active: false });
  runtime.clearJournal();
  await act(() => invalidateDiscussionComments(client, "fixture"));
  expect(replyReads(runtime)).toHaveLength(0);
  hook.rerender({ active: true });
  await waitFor(() => expect(replyReads(runtime)).toHaveLength(3));
});

it("recovers one invalid continuation from the start without losing the reveal target", async () => {
  const { runtime, mount } = await setup({ replyRevealIncrement: 15 });
  const hook = mount();
  await act(() => hook.result.current.reveal());
  runtime.armFailure({ target: "continuation", kind: "default" });
  runtime.clearJournal();
  await act(() => hook.result.current.reveal());
  expect(hook.result.current.items).toHaveLength(30);
  expect(hook.result.current.hasError).toBe(false);
  expect(replyReads(runtime)).toHaveLength(3);
  expect(replyReads(runtime)[1].continuation).toBeUndefined();
});

it("checks actual coverage when a reveal joins a refresh", async () => {
  const { runtime, client, mount } = await setup();
  const hook = mount();
  await act(() => hook.result.current.reveal());
  await act(() => hook.result.current.reveal());
  runtime.configure({ delayMs: 20 });
  let refresh;
  act(() => {
    refresh = invalidateDiscussionComments(client, "fixture");
  });
  await act(async () => {
    await hook.result.current.reveal();
    await refresh;
  });
  expect(hook.result.current.items).toHaveLength(18);
});

it("does not cancel a shared request when one observer leaves", async () => {
  const { runtime, mount } = await setup();
  const a = mount();
  const b = mount();
  runtime.configure({ delayMs: 20 });
  let one;
  let two;

  act(() => {
    one = a.result.current.reveal();
    two = b.result.current.reveal();
  });
  a.unmount();
  await act(async () => {
    await Promise.all([one, two]);
  });
  expect(b.result.current.items).toHaveLength(8);
  expect(replyReads(runtime)).toHaveLength(1);
});

it("does not interpret arbitrary error code fields as a declared continuation failure", async () => {
  const { runtime, adapter, mount } = await setup({ replyRevealIncrement: 15 });
  const hook = mount();
  await act(() => hook.result.current.reveal());
  const read = adapter.getReplies;
  const spy = vi.spyOn(adapter, "getReplies").mockImplementation((params) =>
    params.continuation === undefined
      ? read(params)
      : Promise.reject(
          new (class extends Error {
            code = "invalid-continuation";
          })(),
        ),
  );
  // Only the adapter's declared error type authorizes automatic restart.
  await act(() => hook.result.current.reveal());
  expect(hook.result.current.items).toHaveLength(15);
  expect(hook.result.current.hasError).toBe(true);
  expect(spy).toHaveBeenCalledTimes(1);
  spy.mockRestore();
  runtime.armFailure({ target: "continuation", kind: "default" });
  await act(() => hook.result.current.retry());
  expect(hook.result.current.items).toHaveLength(30);
});

it("uses the currently shown preview as fallback after an unexpanded preview refresh grows", async () => {
  const { preview, mount } = await setup({ replyFetchSize: 2 });
  const hook = mount({ preview: { ...preview, items: preview.items.slice(0, 1) } });
  expect(hook.result.current.items).toHaveLength(1);
  hook.rerender({ preview });
  expect(hook.result.current.items).toHaveLength(3);
  await act(() => hook.result.current.reveal());
  expect(hook.result.current.items).toHaveLength(3);
});

it("permits one restart per reveal attempt and bounds repeated declared continuation failures", async () => {
  const { adapter, mount } = await setup({ replyRevealIncrement: 15 });
  const hook = mount();
  await act(() => hook.result.current.reveal());
  const read = adapter.getReplies;
  let fail = true;
  const spy = vi
    .spyOn(adapter, "getReplies")
    .mockImplementation((params) =>
      params.continuation !== undefined && fail
        ? Promise.reject(new ThreadSpoolError("invalid-continuation"))
        : read(params),
    );
  await act(() => hook.result.current.reveal());
  expect(spy).toHaveBeenCalledTimes(3);
  expect(hook.result.current.items).toHaveLength(15);
  expect(hook.result.current.hasError).toBe(true);
  await act(() => hook.result.current.retry());
  expect(spy).toHaveBeenCalledTimes(6);
  expect(hook.result.current.items).toHaveLength(15);
  fail = false;
  await act(() => hook.result.current.retry());
  expect(hook.result.current.items).toHaveLength(30);
  expect(hook.result.current.hasError).toBe(false);
});
