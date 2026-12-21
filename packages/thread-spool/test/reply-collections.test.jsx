import { it, expect, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient } from "@tanstack/react-query";
import { deferred, lifecycleAdapter } from "./helpers/lifecycle";
import { commentNode, replyOne } from "./fixtures/comments";
import { ThreadSpoolProvider } from "@/react/ThreadSpoolProvider";
import { QueryClientProvider } from "@tanstack/react-query";
import { DiscussionProvider } from "@/react/client/context/DiscussionContext";
import { useReplies } from "@/react/client/hooks/useReplies";
import { ThreadSpoolError } from "@/core/errors";
import { invalidateDiscussionComments } from "@/react/client/queries";

async function setup(config = {}) {
  const items = Array.from({ length: 45 }, (_, index) =>
    commentNode({
      ...replyOne,
      comment: { ...replyOne.comment, id: `reply-${index + 1}` },
    }),
  );

  const preview = { items: items.slice(0, 3), continuation: "3" };

  const adapter = lifecycleAdapter({
    getReplies: vi.fn(async ({ continuation, limit }) => {
      const offset = Number(continuation ?? 0);
      const end = Math.min(offset + limit, items.length);

      return {
        items: items.slice(offset, end),
        continuation: end < items.length ? String(end) : null,
      };
    }),
  });

  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } },
  });

  const wrapper = ({ children }) => (
    <ThreadSpoolProvider
      adapter={adapter}
      session={{ sessionKey: null, user: null }}
      config={{ allowAnonymous: true, ...config }}
    >
      <QueryClientProvider client={client}>
        <DiscussionProvider value={{ discussionId: "fixture" }}>{children}</DiscussionProvider>
      </QueryClientProvider>
    </ThreadSpoolProvider>
  );

  const mount = (props = {}) =>
    renderHook(
      (p) =>
        useReplies({
          parentId: "root-1",
          preview,
          directReplyCount: 45,
          active: true,
          ...p,
        }),
      { wrapper, initialProps: props },
    );

  return { adapter, preview, client, mount };
}

const replyReads = (adapter) => adapter.getReplies.mock.calls.map(([input]) => input);

it("shows previews without reads, starts at fifteen and reveals 3→8→13 locally", async () => {
  const { adapter, mount } = await setup();
  const hook = mount();

  expect(hook.result.current.items).toHaveLength(3);
  expect(replyReads(adapter)).toHaveLength(0);

  await act(() => hook.result.current.reveal());
  expect(hook.result.current.items).toHaveLength(8);
  expect(replyReads(adapter)).toMatchObject([{ limit: 15, continuation: undefined }]);

  await act(() => hook.result.current.reveal());
  expect(hook.result.current.items).toHaveLength(13);
  expect(replyReads(adapter)).toHaveLength(1);
});

it("retains a short incomplete preview fallback and pending retry target without chasing", async () => {
  const { adapter, mount } = await setup({ replyFetchSize: 2 });
  const hook = mount();

  await act(() => hook.result.current.reveal());
  expect(hook.result.current.items).toHaveLength(3);
  expect(replyReads(adapter)).toHaveLength(1);

  adapter.getReplies.mockRejectedValueOnce(new Error("Read failed"));
  await act(() => hook.result.current.reveal());
  expect(hook.result.current.items).toHaveLength(3);
  expect(hook.result.current.hasError).toBe(true);

  await act(() => hook.result.current.retry());
  expect(hook.result.current.items).toHaveLength(4);
  expect(replyReads(adapter)).toHaveLength(3);
});

it("uses completion rather than stale counts or short-slice length", async () => {
  const { adapter, mount } = await setup();
  const complete = mount({ preview: { items: [], continuation: null }, directReplyCount: 100 });

  expect(complete.result.current.hasMore).toBe(false);
  expect(replyReads(adapter)).toHaveLength(0);

  const short = mount({ directReplyCount: 0 });
  adapter.getReplies.mockResolvedValueOnce({ items: [], continuation: "0" });

  await act(() => short.result.current.reveal());
  expect(short.result.current.items).toHaveLength(3);
  expect(short.result.current.hasMore).toBe(true);

  await act(() => short.result.current.reveal());
  expect(short.result.current.items).toHaveLength(8);
});

it("shares fetched data while retaining independent local reveal counts", async () => {
  const { adapter, mount } = await setup();
  const a = mount();
  const b = mount();

  await act(() => a.result.current.reveal());
  expect(a.result.current.items).toHaveLength(8);
  expect(b.result.current.items).toHaveLength(3);

  await act(() => b.result.current.reveal());
  expect(b.result.current.items).toHaveLength(8);
  expect(replyReads(adapter)).toHaveLength(1);
});

it("keeps preview content on start failure and retry does not add another reveal increment", async () => {
  const { adapter, mount } = await setup();
  const hook = mount();

  adapter.getReplies.mockRejectedValueOnce(new Error("Read failed"));
  await act(() => hook.result.current.reveal());
  expect(hook.result.current.items).toHaveLength(3);
  expect(hook.result.current.hasError).toBe(true);

  await act(() => hook.result.current.retry());
  expect(hook.result.current.items).toHaveLength(8);
});

it("refreshes three loaded slices sequentially and defers hidden collections", async () => {
  const { adapter, client, mount } = await setup({ replyRevealIncrement: 15 });
  const hook = mount();

  await act(() => hook.result.current.reveal());
  await act(() => hook.result.current.reveal());
  await act(() => hook.result.current.reveal());
  expect(hook.result.current.items).toHaveLength(45);

  adapter.getReplies.mockClear();
  await act(() => invalidateDiscussionComments(client, "fixture"));
  expect(replyReads(adapter)).toHaveLength(3);
  expect(hook.result.current.items).toHaveLength(45);

  hook.rerender({ active: false });
  adapter.getReplies.mockClear();
  await act(() => invalidateDiscussionComments(client, "fixture"));
  expect(replyReads(adapter)).toHaveLength(0);

  hook.rerender({ active: true });
  await waitFor(() => expect(replyReads(adapter)).toHaveLength(3));
});

it("recovers one invalid continuation from the start without losing the reveal target", async () => {
  const { adapter, mount } = await setup({ replyRevealIncrement: 15 });
  const hook = mount();

  await act(() => hook.result.current.reveal());
  adapter.getReplies.mockRejectedValueOnce(new ThreadSpoolError("invalid-continuation"));
  adapter.getReplies.mockClear();
  await act(() => hook.result.current.reveal());
  expect(hook.result.current.items).toHaveLength(30);
  expect(hook.result.current.hasError).toBe(false);
  expect(replyReads(adapter)).toHaveLength(3);
  expect(replyReads(adapter)[1].continuation).toBeUndefined();
});

it("checks actual coverage when a reveal joins a refresh", async () => {
  const { adapter, client, mount } = await setup();
  const hook = mount();

  await act(() => hook.result.current.reveal());
  await act(() => hook.result.current.reveal());

  const pending = deferred();
  const read = adapter.getReplies.getMockImplementation();

  adapter.getReplies.mockImplementation(async (input) => {
    await pending.promise;
    return read(input);
  });

  let refresh;
  act(() => {
    refresh = invalidateDiscussionComments(client, "fixture");
  });

  await act(async () => {
    const reveal = hook.result.current.reveal();
    pending.resolve();
    await Promise.all([reveal, refresh]);
  });

  expect(hook.result.current.items).toHaveLength(18);
});

it("does not cancel a shared request when one observer leaves", async () => {
  const { adapter, mount } = await setup();
  const a = mount();
  const b = mount();
  const pending = deferred();
  const read = adapter.getReplies.getMockImplementation();

  adapter.getReplies.mockImplementation(async (input) => {
    await pending.promise;
    return read(input);
  });

  let one;
  let two;

  act(() => {
    one = a.result.current.reveal();
    two = b.result.current.reveal();
  });

  a.unmount();
  expect(adapter.getReplies.mock.calls[0][0].signal.aborted).toBe(false);

  await act(async () => {
    pending.resolve();
    await Promise.all([one, two]);
  });

  expect(b.result.current.items).toHaveLength(8);
  expect(replyReads(adapter)).toHaveLength(1);
});

it("does not interpret arbitrary error code fields as a declared continuation failure", async () => {
  const { adapter, mount } = await setup({ replyRevealIncrement: 15 });
  const hook = mount();

  await act(() => hook.result.current.reveal());

  const read = adapter.getReplies.getMockImplementation();
  const spy = adapter.getReplies.mockClear().mockImplementation((params) =>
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

  spy.mockImplementation(read);
  adapter.getReplies.mockRejectedValueOnce(new ThreadSpoolError("invalid-continuation"));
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

  const read = adapter.getReplies.getMockImplementation();
  let fail = true;

  const spy = adapter.getReplies
    .mockClear()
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
