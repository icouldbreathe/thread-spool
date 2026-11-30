import { rootResult } from "./fixtures/comments";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { UI_MOTION } from "@/react/ui/utils/motion";
import { Activity } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ThreadSpool, ThreadSpoolProvider } from "@/index";
import type { RootCommentPage, CommentView, ThreadSpoolAdapter } from "@/core/types";
import { deferred, lifecycleAdapter } from "./helpers/lifecycle";
import { rootComment, replyOne } from "./fixtures/comments";

const kinds = ["root", "reply", "edit", "delete"] as const;
type Kind = (typeof kinds)[number];

afterEach(() => vi.useRealTimers());

async function start(ui: ReturnType<typeof within>, kind: Kind) {
  if (kind === "delete") {
    fireEvent.click(await ui.findByRole("button", { name: "Delete" }));
    const confirm = within(await ui.findByRole("form", { name: "Delete comment" }));
    fireEvent.click(confirm.getByRole("button", { name: "Delete" }));
    return;
  }

  const labels = {
    root: { form: "Comment form", textbox: "Comment text", submit: "Post" },
    reply: { form: "Reply form", textbox: "Reply", submit: "Reply" },
    edit: { form: "Edit form", textbox: "Edit your comment", submit: "Save" },
  }[kind];

  if (kind !== "root")
    fireEvent.click(await ui.findByRole("button", { name: kind === "edit" ? "Edit" : "Reply" }));

  const form = within(await ui.findByRole("form", { name: labels.form }));
  fireEvent.change(await form.findByRole("textbox", { name: labels.textbox }), {
    target: { value: "Original input" },
  });
  if (kind !== "edit")
    fireEvent.change(form.getByRole("textbox", { name: "Name" }), { target: { value: "Guest" } });
  fireEvent.submit(form.getByRole("button", { name: labels.submit }).closest("form")!);
}

function pendingBackend() {
  const pending = deferred<CommentView>();
  const adapter = lifecycleAdapter(
    {
      create: vi.fn().mockReturnValue(pending.promise),
      update: vi.fn().mockReturnValue(pending.promise),
      delete: vi.fn().mockImplementation(() => pending.promise.then(() => undefined)),
    },
    0,
  );
  return { pending, adapter };
}

function writeMethod(adapter: ThreadSpoolAdapter, kind: Kind) {
  if (kind === "edit") return adapter.update;
  if (kind === "delete") return adapter.delete;
  return adapter.create;
}

// remount-A characterizes fresh-instance isolation; B/return-A exercise the in-place identity change.
describe.each(kinds)("deferred %s ownership", (kind) => {
  it.each(["B", "return-A", "remount-A"])(
    "keeps replacement %s interaction independent on success",
    async (replacement) => {
      const { adapter, pending } = pendingBackend();

      const view = (id: string, key = "original") => (
        <ThreadSpoolProvider
          adapter={adapter}
          session={{ sessionKey: null, viewer: null }}
          config={{ allowAnonymous: true }}
        >
          <ThreadSpool key={key} discussionId={id} />
          <ThreadSpool key="observer" discussionId="A" />
        </ThreadSpoolProvider>
      );

      const { container, rerender } = render(view("A"));
      await start(within(container.querySelectorAll("section")[0]), kind);
      await waitFor(() => expect(writeMethod(adapter, kind)).toHaveBeenCalledOnce());
      if (replacement !== "remount-A") rerender(view("B"));
      const id = replacement === "B" ? "B" : "A";
      rerender(view(id, replacement === "remount-A" ? "replacement" : "original"));
      const section = container.querySelectorAll("section")[0];
      const ui = within(section);

      fireEvent.change(await ui.findByRole("combobox", { name: "Sort comments" }), {
        target: { value: "oldest" },
      });
      await ui.findByText(`${id} oldest 1`);
      fireEvent.change(ui.getByRole("textbox", { name: "Comment text" }), {
        target: { value: "Replacement input" },
      });
      fireEvent.click(ui.getByRole("button", { name: "Reply" }));
      const reply = within(await ui.findByRole("form", { name: "Reply form" }));
      fireEvent.change(reply.getByRole("textbox", { name: "Reply" }), {
        target: { value: "Replacement reply" },
      });
      const readsBefore = vi
        .mocked(adapter.getRootComments)
        .mock.calls.filter(([input]) => input.discussionId === "B").length;
      await act(async () => {
        pending.resolve(kind === "reply" ? replyOne : rootComment);
      });
      await waitFor(() =>
        expect(
          vi
            .mocked(adapter.getRootComments)
            .mock.calls.filter(([input]) => input.discussionId === "A").length,
        ).toBeGreaterThan(1),
      );

      expect(ui.getByRole("textbox", { name: "Comment text" })).toHaveValue("Replacement input");
      expect(reply.getByRole("textbox", { name: "Reply" })).toHaveValue("Replacement reply");
      expect(ui.getByRole("combobox", { name: "Sort comments" })).toHaveValue("oldest");
      // Completion leaves no form message of its own; the other discussion keeps its draft.
      expect(ui.getByRole("textbox", { name: "Comment text" })).toHaveValue("Replacement input");
      expect(section.querySelector('[data-highlighted="true"]')).toBeNull();
      expect(
        vi
          .mocked(adapter.getRootComments)
          .mock.calls.filter(([input]) => input.discussionId === "B"),
      ).toHaveLength(readsBefore);
    },
    15000,
  );

  it("keeps late failures out of a replacement while retaining diagnostics", async () => {
    const report = vi.spyOn(console, "error").mockImplementation(() => {});
    const { adapter, pending } = pendingBackend();
    const failure = new Error("old write failure");
    const view = (id: string) => (
      <ThreadSpool adapter={adapter} discussionId={id} config={{ allowAnonymous: true }} />
    );
    try {
      const { rerender, container } = render(view("A"));
      await start(within(container.querySelector("section")!), kind);
      await waitFor(() => expect(writeMethod(adapter, kind)).toHaveBeenCalledOnce());
      rerender(view("B"));
      const input = await screen.findByRole("textbox", { name: "Comment text" });
      fireEvent.change(input, { target: { value: "Replacement input" } });
      await act(async () => {
        pending.reject(failure);
      });
      expect(input).toHaveValue("Replacement input");
      expect(screen.queryByRole("alert")).toBeNull();
      expect(report).toHaveBeenCalledWith(expect.any(String), failure);
    } finally {
      report.mockRestore();
    }
  });
});

it.each(["root", "reply", "edit"] as const)(
  "completes %s while Activity hides the lifecycle",
  async (kind) => {
    const { adapter, pending } = pendingBackend();
    const view = (mode: "visible" | "hidden") => (
      <ThreadSpoolProvider
        adapter={adapter}
        session={{ sessionKey: null, viewer: null }}
        config={{ allowAnonymous: true }}
      >
        <Activity mode={mode}>
          <ThreadSpool discussionId="A" />
        </Activity>
      </ThreadSpoolProvider>
    );
    const { rerender, container } = render(view("visible"));
    await start(within(container.querySelector("section")!), kind);
    await waitFor(() => expect(writeMethod(adapter, kind)).toHaveBeenCalledOnce());
    rerender(view("hidden"));
    await act(async () => {
      pending.resolve(kind === "reply" ? replyOne : rootComment);
    });
    rerender(view("visible"));
    if (kind === "root") {
      expect(screen.getByRole("textbox", { name: "Comment text" })).toHaveValue("");
    } else {
      expect(
        screen.queryByRole("form", { name: kind === "reply" ? "Reply form" : "Edit form" }),
      ).toBeNull();
    }
    // Completion leaves no row of its own: the change is the confirmation.
    expect(document.querySelector("[data-status]")).toBeNull();
    expect(writeMethod(adapter, kind)).toHaveBeenCalledOnce();
  },
);

it.each(["root", "reply", "edit"] as const)(
  "retains %s failure and input while Activity hides the lifecycle",
  async (kind) => {
    const report = vi.spyOn(console, "error").mockImplementation(() => {});
    const { adapter, pending } = pendingBackend();
    const view = (mode: "visible" | "hidden") => (
      <ThreadSpoolProvider
        adapter={adapter}
        session={{ sessionKey: null, viewer: null }}
        config={{ allowAnonymous: true }}
      >
        <Activity mode={mode}>
          <ThreadSpool discussionId="A" />
        </Activity>
      </ThreadSpoolProvider>
    );
    try {
      const { rerender, container } = render(view("visible"));
      await start(within(container.querySelector("section")!), kind);
      await waitFor(() => expect(writeMethod(adapter, kind)).toHaveBeenCalledOnce());
      rerender(view("hidden"));
      await act(async () => {
        pending.reject(new Error("unavailable"));
      });
      rerender(view("visible"));
      const form = within(
        await screen.findByRole("form", {
          name: { root: "Comment form", reply: "Reply form", edit: "Edit form" }[kind],
        }),
      );
      expect(await form.findByRole("alert")).toBeInTheDocument();
      expect(
        form.getByRole("textbox", {
          name: { root: "Comment text", reply: "Reply", edit: "Edit your comment" }[kind],
        }),
      ).toHaveValue("Original input");
      expect(writeMethod(adapter, kind)).toHaveBeenCalledOnce();
    } finally {
      report.mockRestore();
    }
  },
);

it("keeps UI effects obsolete when replacement happens during invalidation", async () => {
  const refresh = deferred<RootCommentPage>();
  const { adapter, pending } = pendingBackend();
  const originalList = adapter.getRootComments;
  let refreshing = false;
  adapter.getRootComments = vi
    .fn()
    .mockImplementation((input) =>
      refreshing && input.discussionId === "A" ? refresh.promise : originalList(input),
    );
  const view = (id: string) => (
    <ThreadSpoolProvider
      adapter={adapter}
      session={{ sessionKey: null, viewer: null }}
      config={{ allowAnonymous: true }}
    >
      <ThreadSpool key="moving" discussionId={id} />
      <ThreadSpool key="observer" discussionId="A" />
    </ThreadSpoolProvider>
  );
  const { rerender, container } = render(view("A"));
  await start(within(container.querySelectorAll("section")[0]), "root");
  await waitFor(() => expect(adapter.create).toHaveBeenCalledOnce());
  refreshing = true;
  await act(async () => {
    pending.resolve(rootComment);
  });
  await waitFor(() =>
    expect(
      vi.mocked(adapter.getRootComments).mock.calls.filter(([input]) => input.discussionId === "A"),
    ).toHaveLength(2),
  );
  rerender(view("B"));
  const ui = within(container.querySelectorAll("section")[0]);
  fireEvent.change(await ui.findByRole("textbox", { name: "Comment text" }), {
    target: { value: "Replacement input" },
  });
  await act(async () => {
    refresh.resolve(rootResult([rootComment], 1));
  });
  expect(ui.getByRole("textbox", { name: "Comment text" })).toHaveValue("Replacement input");
  expect(ui.queryByText("Posted!")).toBeNull();
});

// Characterizes provider-remount isolation; in-place scope capture is covered by B/return-A and hook tests.
it("preserves provider-remount isolation for a completed write", async () => {
  const { adapter: original, pending } = pendingBackend();
  const replacement = lifecycleAdapter();
  const view = (adapter: ThreadSpoolAdapter, key: string) => (
    <ThreadSpoolProvider
      key={key}
      adapter={adapter}
      session={{ sessionKey: null, viewer: null }}
      config={{ allowAnonymous: true }}
    >
      <ThreadSpool discussionId="A" />
    </ThreadSpoolProvider>
  );
  const { rerender, container } = render(view(original, "old"));
  await start(within(container.querySelector("section")!), "root");
  await waitFor(() => expect(original.create).toHaveBeenCalledOnce());
  rerender(view(replacement, "new"));
  await screen.findByText("A newest 1");
  fireEvent.change(screen.getByRole("textbox", { name: "Comment text" }), {
    target: { value: "New backend input" },
  });
  await act(async () => {
    pending.resolve(rootComment);
  });
  expect(replacement.getRootComments).toHaveBeenCalledOnce();
  expect(screen.getByRole("textbox", { name: "Comment text" })).toHaveValue("New backend input");
  expect(screen.queryByText("Posted!")).toBeNull();
});

it("closes an edit on the write's own tick, whatever rerenders follow", async () => {
  const { adapter, pending } = pendingBackend();
  const view = (className: string) => (
    <ThreadSpool adapter={adapter} discussionId="A" classNames={{ root: className }} />
  );
  const { rerender, container } = render(view("original"));
  await start(within(container.querySelector("section")!), "edit");
  await waitFor(() => expect(adapter.update).toHaveBeenCalledOnce());
  await act(async () => {
    pending.resolve(rootComment);
  });
  expect(screen.queryByRole("form", { name: "Edit form" })).toBeNull();
  rerender(view("rerendered"));
  expect(screen.queryByRole("form", { name: "Edit form" })).toBeNull();
  expect(document.querySelector("[data-status]")).toBeNull();
});

it("highlights a posted comment until its dwell ends and restarts that lifetime on a second post", async () => {
  const adapter = lifecycleAdapter({}, 0);
  const { container } = render(
    <ThreadSpool adapter={adapter} discussionId="A" config={{ allowAnonymous: true }} />,
  );
  await screen.findByText("A newest 1");
  vi.useFakeTimers();
  const form = within(screen.getByRole("form", { name: "Comment form" }));
  const post = async (text: string) => {
    fireEvent.change(form.getByRole("textbox", { name: "Comment text" }), {
      target: { value: text },
    });
    fireEvent.change(form.getByRole("textbox", { name: "Name" }), { target: { value: "Guest" } });
    await act(async () => {
      fireEvent.submit(form.getByRole("button", { name: "Post" }).closest("form")!);
      await vi.advanceTimersByTimeAsync(0);
    });
  };
  await post("First post");
  const card = container.querySelector('[data-highlighted="true"]');
  expect(card).not.toBeNull();
  await act(async () => {
    await vi.advanceTimersByTimeAsync(UI_MOTION.highlightDwell / 2);
  });
  await post("Second post");
  expect(card).toHaveAttribute("data-highlighted", "true");
  await act(async () => {
    await vi.advanceTimersByTimeAsync(UI_MOTION.highlightDwell / 2);
  });
  expect(card).toHaveAttribute("data-highlighted", "true");
  await act(async () => {
    await vi.advanceTimersByTimeAsync(UI_MOTION.highlightDwell / 2 - 1);
  });
  expect(card).toHaveAttribute("data-highlighted", "true");
  await act(async () => {
    await vi.advanceTimersByTimeAsync(1);
  });
  expect(card).toHaveAttribute("data-highlighted", "false");
});

it("announces a posted comment once it is on screen and brings it into view", async () => {
  const adapter = lifecycleAdapter({}, 0);
  const scrollIntoView = vi.fn();
  const originalScroll = Element.prototype.scrollIntoView;
  const originalRect = Element.prototype.getBoundingClientRect;
  Element.prototype.scrollIntoView = scrollIntoView;
  try {
    render(<ThreadSpool adapter={adapter} discussionId="A" config={{ allowAnonymous: true }} />);
    await screen.findByText("A newest 1");
    // Place every element below the fold, as a comment on a long page would be.
    Element.prototype.getBoundingClientRect = function () {
      return {
        top: 5000,
        bottom: 5100,
        left: 0,
        right: 0,
        width: 0,
        height: 100,
        x: 0,
        y: 5000,
      } as DOMRect;
    };
    vi.useFakeTimers();
    const form = within(screen.getByRole("form", { name: "Comment form" }));
    fireEvent.change(form.getByRole("textbox", { name: "Comment text" }), {
      target: { value: "Announced post" },
    });
    fireEvent.change(form.getByRole("textbox", { name: "Name" }), { target: { value: "Guest" } });
    await act(async () => {
      fireEvent.submit(form.getByRole("button", { name: "Post" }).closest("form")!);
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(screen.getByRole("status")).toHaveTextContent("Comment posted");
    expect(scrollIntoView).toHaveBeenCalledWith(expect.objectContaining({ block: "nearest" }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(UI_MOTION.highlightDwell);
    });
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  } finally {
    Element.prototype.scrollIntoView = originalScroll;
    Element.prototype.getBoundingClientRect = originalRect;
  }
});

it("leaves a posted comment where it is when it is already in view", async () => {
  const adapter = lifecycleAdapter({}, 0);
  const scrollIntoView = vi.fn();
  const originalScroll = Element.prototype.scrollIntoView;
  Element.prototype.scrollIntoView = scrollIntoView;
  try {
    const { container } = render(
      <ThreadSpool adapter={adapter} discussionId="A" config={{ allowAnonymous: true }} />,
    );
    await screen.findByText("A newest 1");
    const form = within(screen.getByRole("form", { name: "Comment form" }));
    fireEvent.change(form.getByRole("textbox", { name: "Comment text" }), {
      target: { value: "Visible post" },
    });
    fireEvent.change(form.getByRole("textbox", { name: "Name" }), { target: { value: "Guest" } });
    fireEvent.submit(form.getByRole("button", { name: "Post" }).closest("form")!);
    await waitFor(() =>
      expect(container.querySelector('[data-highlighted="true"]')).not.toBeNull(),
    );
    expect(scrollIntoView).not.toHaveBeenCalled();
  } finally {
    Element.prototype.scrollIntoView = originalScroll;
  }
});

it.each(["root", "reply", "edit"] as const)(
  "blocks repeated %s submissions while a write is pending",
  async (kind) => {
    const { adapter, pending } = pendingBackend();
    const { container } = render(
      <ThreadSpool adapter={adapter} discussionId="A" config={{ allowAnonymous: true }} />,
    );
    await start(within(container.querySelector("section")!), kind);
    const write = writeMethod(adapter, kind);
    await waitFor(() => expect(write).toHaveBeenCalledOnce());
    const name = kind === "root" ? "Comment form" : kind === "reply" ? "Reply form" : "Edit form";
    const form = screen.getByRole("form", { name });
    fireEvent.submit(form);
    expect(write).toHaveBeenCalledOnce();
    const text = within(form).getByRole("textbox", {
      name: kind === "root" ? "Comment text" : kind === "reply" ? "Reply" : "Edit your comment",
    });
    expect(text).toBeDisabled();
    fireEvent.change(text, { target: { value: "Another submission" } });
    fireEvent.submit(form);
    expect(write).toHaveBeenCalledOnce();
    await act(async () => {
      pending.resolve(rootComment);
    });
    // Completed: the reply and edit forms are gone, and the composer has nothing
    // left to submit, so a second write cannot start from the same draft.
    if (kind === "root") {
      expect(screen.getByRole("textbox", { name: "Comment text" })).toHaveValue("");
      fireEvent.submit(screen.getByRole("form", { name }));
    } else {
      expect(screen.queryByRole("form", { name })).toBeNull();
    }
    expect(write).toHaveBeenCalledOnce();
  },
);
