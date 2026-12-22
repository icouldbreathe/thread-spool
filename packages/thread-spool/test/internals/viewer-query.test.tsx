import { useQueryClient } from "@tanstack/react-query";
import { act, renderHook, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { ThreadSpool, ThreadSpoolProvider, type Viewer, type ViewerParams } from "@/index";
import { useViewer } from "@/react/client/hooks/useViewer";
import { threadSpoolKeys } from "@/react/client/queries";
import { deferred, lifecycleAdapter } from "../helpers/lifecycle";
import { makeViewer } from "../helpers/viewer";
import { DiscussionProvider } from "@/react/client/context/DiscussionContext";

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
