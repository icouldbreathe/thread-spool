import { rootResult } from "./fixtures/comments";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ThreadSpool, ThreadSpoolProvider, type ThreadSpoolProps } from "@/index";
import type { RootPage } from "@/core/types";
import { deferred, lifecycleAdapter } from "./helpers/lifecycle";
import { rootComment } from "./fixtures/comments";

afterEach(() => vi.useRealTimers());

it("starts fresh on a same-ID host remount while retaining provider data", async () => {
  const adapter = lifecycleAdapter();
  const view = (key: string) => (
    <ThreadSpoolProvider
      adapter={adapter}
      session={{ sessionKey: null, user: null }}
      config={{ allowAnonymous: true }}
    >
      <ThreadSpool key={key} discussionId="A" />
    </ThreadSpoolProvider>
  );

  const { rerender } = render(view("first"));
  fireEvent.change(await screen.findByRole("textbox", { name: "Comment text" }), {
    target: { value: "Old A" },
  });
  await screen.findByText("A newest 1");
  rerender(view("second"));
  expect(await screen.findByRole("textbox", { name: "Comment text" })).toHaveValue("");
  expect(screen.getByText("A newest 1")).toBeInTheDocument();
  expect(adapter.getRoots).toHaveBeenCalledTimes(1);
});

it("replaces a render-error boundary with the discussion and its presentation root", async () => {
  const report = vi.spyOn(console, "error").mockImplementation(() => {});
  const adapter = lifecycleAdapter();

  // A comment that fails is kept to its own row, so the failure comes from outside the feed.
  const Prompt: NonNullable<ThreadSpoolProps["components"]>["SignInPrompt"] = () => {
    throw new Error("A render failure");
  };

  const Healthy: NonNullable<ThreadSpoolProps["components"]>["SignInPrompt"] = () => (
    <p>Healthy B</p>
  );

  const view = (id: string) => (
    <ThreadSpool
      adapter={adapter}
      discussionId={id}
      session={{ sessionKey: null, user: null, onSignIn: () => {} }}
      components={{ SignInPrompt: id === "A" ? Prompt : Healthy }}
    />
  );

  try {
    const { rerender, container } = render(view("A"));
    await screen.findByText("We couldn’t display the discussion. Please try again.");

    const oldRoot = container.querySelector("section");
    rerender(view("B"));
    await screen.findByText("Healthy B");
    expect(container.querySelector("section")).not.toBe(oldRoot);
    expect(screen.queryByText("We couldn’t display the discussion. Please try again.")).toBeNull();
  } finally {
    report.mockRestore();
  }
});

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

it("lets the final root observer cancel its read without reporting a failure", async () => {
  const report = vi.spyOn(console, "error").mockImplementation(() => {});
  const pending = deferred<RootPage>();
  let signal: AbortSignal | undefined;

  const adapter = lifecycleAdapter({
    getRoots: vi.fn().mockImplementation((input) => {
      signal = input.signal;
      return pending.promise;
    }),
  });

  try {
    const { unmount } = render(<ThreadSpool adapter={adapter} discussionId="A" />);
    await waitFor(() => expect(signal).toBeDefined());

    unmount();
    expect(signal?.aborted).toBe(true);

    await act(async () => {
      pending.resolve(rootResult([], 1));
    });
    expect(
      report.mock.calls.filter(([message]) => message === "Failed to load comments:"),
    ).toHaveLength(0);
  } finally {
    report.mockRestore();
  }
});
