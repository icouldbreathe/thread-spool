import { useQueryClient } from "@tanstack/react-query";
import { act, render, renderHook, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { ThreadSpool, ThreadSpoolProvider, type ViewerCommentPolicy } from "@/index";
import { ThreadSpoolError } from "@/core/errors";
import { useViewerCommentPolicy } from "@/react/client/hooks/useViewerCommentPolicy";
import { threadSpoolKeys } from "@/react/client/queries";
import { rootComment, rootResult } from "./fixtures/comments";
import { deferred, lifecycleAdapter } from "./helpers/lifecycle";

it("reports each failed shared policy request once across observers, including a later request", async () => {
  const failure = new Error("private policy detail");
  const report = vi.spyOn(console, "error").mockImplementation(() => {});
  const adapter = lifecycleAdapter({ getViewerCommentPolicy: vi.fn().mockRejectedValue(failure) });
  const { result } = renderHook(
    () => ({ first: useViewerCommentPolicy(), second: useViewerCommentPolicy() }),
    {
      wrapper: ({ children }) => (
        <ThreadSpoolProvider adapter={adapter} session={{ sessionKey: null, viewer: null }}>
          {children}
        </ThreadSpoolProvider>
      ),
    },
  );
  await waitFor(() => expect(result.current.second.isError).toBe(true));
  expect(result.current.first.error).toBe(failure);
  expect(adapter.getViewerCommentPolicy).toHaveBeenCalledTimes(1);
  expect(report).toHaveBeenCalledExactlyOnceWith("Failed to load viewer policy:", failure);

  await act(() => result.current.first.refetch());
  expect(adapter.getViewerCommentPolicy).toHaveBeenCalledTimes(2);
  expect(report).toHaveBeenCalledTimes(2);
  expect(report).toHaveBeenLastCalledWith("Failed to load viewer policy:", failure);
});

it("does not report a cached policy failure again when another observer mounts", async () => {
  const policy = { viewerId: null, canModerate: true, editWindowSeconds: 300 };
  const failure = new Error("background policy failure");
  const report = vi.spyOn(console, "error").mockImplementation(() => {});
  const nextRequest = deferred<ViewerCommentPolicy>();
  const adapter = lifecycleAdapter(
    {
      getViewerCommentPolicy: vi
        .fn()
        .mockResolvedValueOnce(policy)
        .mockRejectedValueOnce(failure)
        .mockReturnValue(nextRequest.promise),
    },
    0,
  );
  let additional = false;
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <ThreadSpoolProvider adapter={adapter} session={{ sessionKey: null, viewer: null }}>
      {children}
      <ThreadSpool discussionId="original" />
      {additional && <ThreadSpool discussionId="additional" />}
    </ThreadSpoolProvider>
  );
  const { result, rerender } = renderHook(() => useViewerCommentPolicy(), { wrapper });
  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  await screen.findByRole("button", { name: "Edit" });
  await act(() => result.current.refetch());
  await waitFor(() => expect(result.current.isError).toBe(true));
  expect(result.current.data).toEqual(policy);
  expect(screen.getByRole("button", { name: "Edit" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Delete" })).toBeInTheDocument();
  expect(report).toHaveBeenCalledExactlyOnceWith("Failed to load viewer policy:", failure);

  // Mounting starts a stale read, but its cached error is not a new request failure.
  additional = true;
  rerender();
  await screen.findByText("additional newest 1");
  expect(adapter.getViewerCommentPolicy).toHaveBeenCalledTimes(3);
  expect(result.current.data).toEqual(policy);
  expect(screen.getAllByRole("button", { name: "Edit" })).toHaveLength(2);
  expect(screen.getAllByRole("button", { name: "Delete" })).toHaveLength(2);
  expect(report).toHaveBeenCalledTimes(1);
  await act(async () => nextRequest.reject(failure));
  await waitFor(() => expect(report).toHaveBeenCalledTimes(2));
  expect(report).toHaveBeenLastCalledWith("Failed to load viewer policy:", failure);
});

it("reports only the terminal policy failure after the internal client's bounded retries", async () => {
  const failure = new ThreadSpoolError("unavailable");
  const report = vi.spyOn(console, "error").mockImplementation(() => {});
  const adapter = lifecycleAdapter({ getViewerCommentPolicy: vi.fn().mockRejectedValue(failure) });
  const { result } = renderHook(() => useViewerCommentPolicy(), {
    wrapper: ({ children }) => (
      <ThreadSpoolProvider adapter={adapter} session={{ sessionKey: null, viewer: null }}>
        {children}
      </ThreadSpoolProvider>
    ),
  });
  await waitFor(() => expect(result.current.failureCount).toBe(1));
  expect(report).not.toHaveBeenCalled();
  await waitFor(() => expect(result.current.isError).toBe(true), { timeout: 5000 });
  expect(adapter.getViewerCommentPolicy).toHaveBeenCalledTimes(3);
  expect(report).toHaveBeenCalledExactlyOnceWith("Failed to load viewer policy:", failure);
}, 10000);

it("keeps requested policy cancellation quiet", async () => {
  const report = vi.spyOn(console, "error").mockImplementation(() => {});
  const adapter = lifecycleAdapter({
    getViewerCommentPolicy: vi.fn(
      (signal?: AbortSignal) =>
        new Promise<ViewerCommentPolicy>((_resolve, reject) => {
          if (!signal) throw new Error("Missing signal");
          signal.addEventListener("abort", () => reject(signal.reason), { once: true });
        }),
    ),
  });
  const { result } = renderHook(
    () => ({ policy: useViewerCommentPolicy(), client: useQueryClient() }),
    {
      wrapper: ({ children }) => (
        <ThreadSpoolProvider adapter={adapter} session={{ sessionKey: null, viewer: null }}>
          {children}
        </ThreadSpoolProvider>
      ),
    },
  );
  await waitFor(() => expect(adapter.getViewerCommentPolicy).toHaveBeenCalledTimes(1));
  expect(result.current.policy.fetchStatus).toBe("fetching");
  await act(() =>
    result.current.client.cancelQueries({ queryKey: threadSpoolKeys.viewerPolicy(null) }),
  );
  await waitFor(() => expect(result.current.policy.fetchStatus).toBe("idle"));
  expect(result.current.policy.isError).toBe(false);
  expect(report).not.toHaveBeenCalled();
});

it("retains original diagnostics for an independent policy AbortError", async () => {
  const failure = new DOMException("independent policy abort", "AbortError");
  const report = vi.spyOn(console, "error").mockImplementation(() => {});
  const adapter = lifecycleAdapter({ getViewerCommentPolicy: vi.fn().mockRejectedValue(failure) });
  const { result } = renderHook(() => useViewerCommentPolicy(), {
    wrapper: ({ children }) => (
      <ThreadSpoolProvider adapter={adapter} session={{ sessionKey: null, viewer: null }}>
        {children}
      </ThreadSpoolProvider>
    ),
  });
  await waitFor(() => expect(result.current.isError).toBe(true));
  expect(result.current.error).toBe(failure);
  expect(report).toHaveBeenCalledExactlyOnceWith("Failed to load viewer policy:", failure);
});

it("reports once per independent provider with multiple cards and keeps missing policy local", async () => {
  const firstFailure = new Error("private first provider");
  const secondFailure = new Error("private second provider");
  const report = vi.spyOn(console, "error").mockImplementation(() => {});
  const firstRequest = deferred<ViewerCommentPolicy>();
  const secondRequest = deferred<ViewerCommentPolicy>();
  const page = rootResult([
    { ...rootComment, directReplyCount: 0 },
    { ...rootComment, directReplyCount: 0, comment: { ...rootComment.comment, id: "root-2" } },
  ]);
  const first = lifecycleAdapter({
    getRootComments: vi.fn().mockResolvedValue(page),
    getViewerCommentPolicy: vi.fn().mockReturnValue(firstRequest.promise),
  });
  const second = lifecycleAdapter({
    getRootComments: vi.fn().mockResolvedValue(page),
    getViewerCommentPolicy: vi.fn().mockReturnValue(secondRequest.promise),
  });
  render(
    <>
      <ThreadSpool
        adapter={first}
        discussionId="same"
        session={{ sessionKey: "same", viewer: null }}
      />
      <ThreadSpool
        adapter={second}
        discussionId="same"
        session={{ sessionKey: "same", viewer: null }}
      />
    </>,
  );
  await waitFor(() => expect(screen.getAllByText("Root comment")).toHaveLength(4));
  await act(async () => {
    firstRequest.reject(firstFailure);
    secondRequest.reject(secondFailure);
  });
  await waitFor(() => expect(report).toHaveBeenCalledTimes(2));
  expect(report).toHaveBeenCalledWith("Failed to load viewer policy:", firstFailure);
  expect(report).toHaveBeenCalledWith("Failed to load viewer policy:", secondFailure);
  expect(first.getViewerCommentPolicy).toHaveBeenCalledTimes(1);
  expect(second.getViewerCommentPolicy).toHaveBeenCalledTimes(1);
  expect(screen.getAllByText("Root comment")).toHaveLength(4);
  expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Delete" })).toBeNull();
  expect(screen.queryByText(/private .* provider/)).toBeNull();
  expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
});
