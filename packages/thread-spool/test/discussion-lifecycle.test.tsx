import { rootResult } from "./fixtures/comments";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ThreadSpool, ThreadSpoolProvider, type ThreadSpoolProps } from "@/index";
import type { RootPage } from "@/core/types";
import { deferred, lifecycleAdapter } from "./helpers/lifecycle";
import { rootComment } from "./fixtures/comments";

const modes = ["self-contained", "surrounding"] as const;

afterEach(() => vi.useRealTimers());

function setup(mode: (typeof modes)[number], replies = 0) {
  const adapter = lifecycleAdapter({}, replies);
  const view = (
    id: string,
    extra: Partial<Pick<ThreadSpoolProps, "classNames" | "components" | "discussionOwnerId">> = {},
  ) =>
    mode === "self-contained" ? (
      <ThreadSpool
        adapter={adapter}
        discussionId={id}
        config={{ allowAnonymous: true }}
        {...extra}
      />
    ) : (
      <ThreadSpoolProvider
        adapter={adapter}
        session={{ sessionKey: null, user: null }}
        config={{ allowAnonymous: true }}
      >
        <ThreadSpool discussionId={id} {...extra} />
      </ThreadSpoolProvider>
    );

  return { adapter, view };
}

describe.each(modes)("discussion lifecycle in %s mode", (mode) => {
  it("renders a named discussion and form with whole-discussion visibility owned by the host", async () => {
    const { view } = setup(mode);
    render(view("A"));
    expect(screen.getByRole("region", { name: "Comments" })).toBeInTheDocument();
    expect(await screen.findByRole("form", { name: "Comment form" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Collapse comments" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Expand comments" })).toBeNull();
  });

  it("resets main and reply inputs on A -> B -> A", async () => {
    const { view, adapter } = setup(mode);
    const { rerender } = render(view("A"));

    fireEvent.change(await screen.findByRole("textbox", { name: "Comment text" }), {
      target: { value: "Main work" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Name" }), {
      target: { value: "Main guest" },
    });
    fireEvent.click(await screen.findByRole("button", { name: "Reply" }));

    const reply = within(await screen.findByRole("form", { name: "Reply form" }));
    fireEvent.change(reply.getByRole("textbox", { name: "Reply" }), {
      target: { value: "Reply work" },
    });
    fireEvent.change(reply.getByRole("textbox", { name: "Name" }), {
      target: { value: "Reply guest" },
    });

    for (const id of ["B", "A"]) {
      rerender(view(id));
      await screen.findByText(`${id} newest 1`);

      const main = within(screen.getByRole("form", { name: "Comment form" }));
      expect(main.getByRole("textbox", { name: "Comment text" })).toHaveValue("");
      expect(main.getByRole("textbox", { name: "Name" })).toHaveValue("");
      expect(screen.queryByRole("form", { name: "Reply form" })).toBeNull();
    }

    fireEvent.click(screen.getByRole("button", { name: "Reply" }));
    expect(
      within(await screen.findByRole("form", { name: "Reply form" })).getByRole("textbox", {
        name: "Reply",
      }),
    ).toHaveValue("");

    expect(adapter.getRoots).toHaveBeenCalledTimes(2);
  }, 15000);

  it("discards an edit on identity replacement", async () => {
    const { view } = setup(mode);
    const { rerender } = render(view("A"));

    fireEvent.click(await screen.findByRole("button", { name: "Edit" }));
    fireEvent.change(await screen.findByRole("textbox", { name: "Edit your comment" }), {
      target: { value: "Unsubmitted edit" },
    });
    rerender(view("B"));
    await screen.findByText("B newest 1");
    expect(screen.queryByRole("form", { name: "Edit form" })).toBeNull();

    rerender(view("A"));
    fireEvent.click(await screen.findByRole("button", { name: "Edit" }));
    expect(await screen.findByRole("textbox", { name: "Edit your comment" })).toHaveValue(
      "A newest 1",
    );
  }, 15000);

  it("resets sort and page on replacement", async () => {
    const { view } = setup(mode);
    const { rerender } = render(view("A"));

    fireEvent.change(await screen.findByRole("combobox", { name: "Sort comments" }), {
      target: { value: "oldest" },
    });
    await screen.findByText("A oldest 1");
    fireEvent.click(screen.getByRole("button", { name: "2" }));
    await screen.findByText("A oldest 2");
    rerender(view("B"));
    await screen.findByText("B newest 1");
    expect(screen.getByRole("combobox", { name: "Sort comments" })).toHaveValue("newest");
    expect(screen.getByRole("button", { name: "1" })).toHaveAttribute("aria-current", "page");
  });

  it("resets reply expansion on discussion replacement", async () => {
    const { view } = setup(mode, 2);
    const { rerender } = render(view("A"));

    fireEvent.click(await screen.findByRole("button", { name: "Hide 2 replies" }));
    expect(screen.getByRole("button", { name: "View 2 replies" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );

    rerender(view("B"));
    expect(await screen.findByRole("button", { name: "Hide 2 replies" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });
});

it("preserves local input on session and presentation rerenders", async () => {
  const adapter = lifecycleAdapter();
  const view = (changed: boolean) => (
    <ThreadSpool
      adapter={adapter}
      discussionId="A"
      session={{ sessionKey: changed ? "new-session" : null, user: null }}
      classNames={changed ? { root: "updated" } : {}}
    />
  );

  const { rerender } = render(view(false));
  const input = await screen.findByRole("textbox", { name: "Comment text" });

  fireEvent.change(input, { target: { value: "Keep this input" } });
  rerender(view(true));
  expect(await screen.findByRole("textbox", { name: "Comment text" })).toHaveValue(
    "Keep this input",
  );
  expect(adapter.getRoots).toHaveBeenCalledTimes(1);
});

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
