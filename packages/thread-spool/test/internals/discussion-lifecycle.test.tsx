import { rootResult } from "../fixtures/comments";
import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ThreadSpool, ThreadSpoolProvider } from "@/index";
import type { RootPage } from "@/core/types";
import { deferred, lifecycleAdapter } from "../helpers/lifecycle";
import { rootComment } from "../fixtures/comments";

afterEach(() => vi.useRealTimers());

it("retains a shared pending root read when its originating section leaves", async () => {
  const page = deferred<RootPage>();
  let signal: AbortSignal | undefined;

  const adapter = lifecycleAdapter({
    getRoots: vi.fn().mockImplementation((input) => {
      if (input.discussionId === "A") {
        signal = input.signal;
        return page.promise;
      }
      return Promise.resolve(rootResult([], 1));
    }),
  });

  const view = (id: string, keep = true) => (
    <ThreadSpoolProvider
      adapter={adapter}
      session={{ sessionKey: null, user: null }}
      config={{ allowAnonymous: true }}
    >
      <ThreadSpool key="moving" discussionId={id} />
      {keep && <ThreadSpool key="staying" discussionId="A" />}
    </ThreadSpoolProvider>
  );

  const { rerender } = render(view("A"));
  await waitFor(() => expect(signal).toBeDefined());

  rerender(view("B"));
  expect(signal?.aborted).toBe(false);

  await act(async () => {
    page.resolve(rootResult([{ ...rootComment, directReplyCount: 0 }], 1));
  });
  expect(await screen.findByText("Root comment")).toBeInTheDocument();
  expect(adapter.getRoots).toHaveBeenCalledTimes(2);
});

it("cancels its read when the last discussion showing it leaves", async () => {
  let signal: AbortSignal | undefined;

  const adapter = lifecycleAdapter({
    getRoots: vi.fn().mockImplementation((input) => {
      signal = input.signal;
      return deferred<RootPage>().promise;
    }),
  });

  const { unmount } = render(<ThreadSpool adapter={adapter} discussionId="A" />);
  await waitFor(() => expect(signal).toBeDefined());
  expect(signal?.aborted).toBe(false);

  unmount();
  expect(signal?.aborted).toBe(true);
});
