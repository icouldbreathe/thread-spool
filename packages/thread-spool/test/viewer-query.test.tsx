import { useQueryClient } from "@tanstack/react-query";
import { act, render, renderHook, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { ThreadSpool, ThreadSpoolProvider, type Viewer, type ViewerParams } from "@/index";
import { ThreadSpoolError } from "@/core/errors";
import { useViewer } from "@/react/client/hooks/useViewer";
import { threadSpoolKeys } from "@/react/client/queries";
import { rootComment, rootResult } from "./fixtures/comments";
import { deferred, lifecycleAdapter } from "./helpers/lifecycle";
import { makeViewer } from "./helpers/viewer";
import { DiscussionProvider } from "@/react/client/context/DiscussionContext";

it("reports each failed shared viewer request once across observers, including a later request", async () => {
  const failure = new Error("private viewer detail");
  const report = vi.spyOn(console, "error").mockImplementation(() => {});
  const adapter = lifecycleAdapter({ getViewer: vi.fn().mockRejectedValue(failure) });

  const { result } = renderHook(() => ({ first: useViewer(), second: useViewer() }), {
    wrapper: ({ children }) => (
      <ThreadSpoolProvider adapter={adapter} session={{ sessionKey: null, user: null }}>
        <DiscussionProvider value={{ discussionId: "post-1" }}>{children}</DiscussionProvider>
      </ThreadSpoolProvider>
    ),
  });

  await waitFor(() => expect(result.current.second.isError).toBe(true));
  expect(result.current.first.error).toBe(failure);
  expect(adapter.getViewer).toHaveBeenCalledTimes(1);
  expect(report).toHaveBeenCalledExactlyOnceWith("Failed to load viewer:", failure);

  await act(() => result.current.first.refetch());
  expect(adapter.getViewer).toHaveBeenCalledTimes(2);
  expect(report).toHaveBeenCalledTimes(2);
  expect(report).toHaveBeenLastCalledWith("Failed to load viewer:", failure);
});

it("does not report a cached viewer failure again when another observer mounts", async () => {
  const viewer = makeViewer({ moderator: true, windowSeconds: 300 });
  const failure = new Error("background viewer failure");
  const report = vi.spyOn(console, "error").mockImplementation(() => {});
  const nextRequest = deferred<Viewer>();

  const adapter = lifecycleAdapter(
    {
      getViewer: vi
        .fn()
        .mockResolvedValueOnce(viewer)
        .mockRejectedValueOnce(failure)
        .mockReturnValue(nextRequest.promise),
    },
    0,
  );

  let additional = false;
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <ThreadSpoolProvider adapter={adapter} session={{ sessionKey: null, user: null }}>
      <DiscussionProvider value={{ discussionId: "original" }}>{children}</DiscussionProvider>
      <ThreadSpool discussionId="original" />
      {additional && <ThreadSpool discussionId="original" />}
    </ThreadSpoolProvider>
  );

  const { result, rerender } = renderHook(() => useViewer(), { wrapper });
  await waitFor(() => expect(result.current.isSuccess).toBe(true));

  await screen.findByRole("button", { name: "Edit" });
  await act(() => result.current.refetch());
  await waitFor(() => expect(result.current.isError).toBe(true));
  expect(result.current.data).toEqual(viewer);
  expect(screen.getByRole("button", { name: "Edit" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Delete" })).toBeInTheDocument();
  expect(report).toHaveBeenCalledExactlyOnceWith("Failed to load viewer:", failure);

  // Mounting starts a stale read, but its cached error is not a new request failure.
  additional = true;
  rerender();
  await waitFor(() => expect(screen.getAllByText("original newest 1")).toHaveLength(2));
  expect(adapter.getViewer).toHaveBeenCalledTimes(3);
  expect(result.current.data).toEqual(viewer);
  expect(screen.getAllByRole("button", { name: "Edit" })).toHaveLength(2);
  expect(screen.getAllByRole("button", { name: "Delete" })).toHaveLength(2);
  expect(report).toHaveBeenCalledTimes(1);

  await act(async () => nextRequest.reject(failure));
  await waitFor(() => expect(report).toHaveBeenCalledTimes(2));
  expect(report).toHaveBeenLastCalledWith("Failed to load viewer:", failure);
});

it("reports only the terminal viewer failure after the internal client's bounded retries", async () => {
  const failure = new ThreadSpoolError("unavailable");
  const report = vi.spyOn(console, "error").mockImplementation(() => {});
  const adapter = lifecycleAdapter({ getViewer: vi.fn().mockRejectedValue(failure) });

  const { result } = renderHook(() => useViewer(), {
    wrapper: ({ children }) => (
      <ThreadSpoolProvider adapter={adapter} session={{ sessionKey: null, user: null }}>
        <DiscussionProvider value={{ discussionId: "post-1" }}>{children}</DiscussionProvider>
      </ThreadSpoolProvider>
    ),
  });

  await waitFor(() => expect(result.current.failureCount).toBe(1));
  expect(report).not.toHaveBeenCalled();
  await waitFor(() => expect(result.current.isError).toBe(true), { timeout: 5000 });
  expect(adapter.getViewer).toHaveBeenCalledTimes(3);
  expect(report).toHaveBeenCalledExactlyOnceWith("Failed to load viewer:", failure);
}, 10000);

it("keeps requested viewer cancellation quiet", async () => {
  const report = vi.spyOn(console, "error").mockImplementation(() => {});

  const adapter = lifecycleAdapter({
    getViewer: vi.fn(
      ({ signal }: ViewerParams) =>
        new Promise<Viewer>((_resolve, reject) => {
          if (!signal) throw new Error("Missing signal");
          signal.addEventListener("abort", () => reject(signal.reason), { once: true });
        }),
    ),
  });

  const { result } = renderHook(() => ({ viewer: useViewer(), client: useQueryClient() }), {
    wrapper: ({ children }) => (
      <ThreadSpoolProvider adapter={adapter} session={{ sessionKey: null, user: null }}>
        <DiscussionProvider value={{ discussionId: "post-1" }}>{children}</DiscussionProvider>
      </ThreadSpoolProvider>
    ),
  });

  await waitFor(() => expect(adapter.getViewer).toHaveBeenCalledTimes(1));
  expect(result.current.viewer.fetchStatus).toBe("fetching");

  await act(() =>
    result.current.client.cancelQueries({ queryKey: threadSpoolKeys.viewer(null, "post-1") }),
  );
  await waitFor(() => expect(result.current.viewer.fetchStatus).toBe("idle"));
  expect(result.current.viewer.isError).toBe(false);
  expect(report).not.toHaveBeenCalled();
});

it("retains original diagnostics for an independent viewer AbortError", async () => {
  const failure = new DOMException("independent viewer abort", "AbortError");
  const report = vi.spyOn(console, "error").mockImplementation(() => {});
  const adapter = lifecycleAdapter({ getViewer: vi.fn().mockRejectedValue(failure) });

  const { result } = renderHook(() => useViewer(), {
    wrapper: ({ children }) => (
      <ThreadSpoolProvider adapter={adapter} session={{ sessionKey: null, user: null }}>
        <DiscussionProvider value={{ discussionId: "post-1" }}>{children}</DiscussionProvider>
      </ThreadSpoolProvider>
    ),
  });

  await waitFor(() => expect(result.current.isError).toBe(true));
  expect(result.current.error).toBe(failure);
  expect(report).toHaveBeenCalledExactlyOnceWith("Failed to load viewer:", failure);
});

it("reports once per independent provider with multiple cards and keeps missing viewer local", async () => {
  const firstFailure = new Error("private first provider");
  const secondFailure = new Error("private second provider");
  const report = vi.spyOn(console, "error").mockImplementation(() => {});
  const firstRequest = deferred<Viewer>();
  const secondRequest = deferred<Viewer>();

  const page = rootResult([
    { ...rootComment, directReplyCount: 0 },
    { ...rootComment, directReplyCount: 0, comment: { ...rootComment.comment, id: "root-2" } },
  ]);

  const first = lifecycleAdapter({
    getRoots: vi.fn().mockResolvedValue(page),
    getViewer: vi.fn().mockReturnValue(firstRequest.promise),
  });

  const second = lifecycleAdapter({
    getRoots: vi.fn().mockResolvedValue(page),
    getViewer: vi.fn().mockReturnValue(secondRequest.promise),
  });

  render(
    <>
      <ThreadSpool
        adapter={first}
        discussionId="same"
        session={{ sessionKey: "same", user: null }}
      />
      <ThreadSpool
        adapter={second}
        discussionId="same"
        session={{ sessionKey: "same", user: null }}
      />
    </>,
  );

  await waitFor(() => expect(screen.getAllByText("Root comment")).toHaveLength(4));

  await act(async () => {
    firstRequest.reject(firstFailure);
    secondRequest.reject(secondFailure);
  });

  await waitFor(() => expect(report).toHaveBeenCalledTimes(2));
  expect(report).toHaveBeenCalledWith("Failed to load viewer:", firstFailure);
  expect(report).toHaveBeenCalledWith("Failed to load viewer:", secondFailure);
  expect(first.getViewer).toHaveBeenCalledTimes(1);
  expect(second.getViewer).toHaveBeenCalledTimes(1);
  expect(screen.getAllByText("Root comment")).toHaveLength(4);
  expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Delete" })).toBeNull();
  expect(screen.queryByText(/private .* provider/)).toBeNull();
  expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
});
