import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ThreadSpool } from "@/index";
import type { CommentView, CreatedComment } from "@/core/types";
import { rootComment, rootResult, replyOne } from "./fixtures/comments";
import { deferred, lifecycleAdapter } from "./helpers/lifecycle";

afterEach(() => vi.useRealTimers());

function comment(id: string, text: string): CommentView {
  return {
    ...rootComment,
    directReplyCount: 0,
    comment: {
      ...rootComment.comment,
      id,
      body: { source: { value: text, mimeType: "text/plain" } },
    },
  };
}

const first = comment("a", "Comment A");
const second = comment("b", "Comment B");

function card(text: string) {
  const element = screen.getByText(text).closest<HTMLElement>(".thread-spool-comment");
  if (!element) throw new Error(`Missing card for ${text}`);
  return within(element);
}

it.each([false, true])(
  "keeps B's newer reply when A's deletion completes (A had an inline form: %s)",
  async (openFirst) => {
    const deletion = deferred<void>();
    let deleted = false;
    const adapter = lifecycleAdapter({
      getRootComments: async () => rootResult(deleted ? [second] : [first, second]),
      delete: async () => {
        await deletion.promise;
        deleted = true;
      },
    });
    render(
      <ThreadSpool adapter={adapter} discussionId="discussion" config={{ allowAnonymous: true }} />,
    );
    await screen.findByText("Comment A");
    const firstCard = card("Comment A");
    const secondCard = card("Comment B");
    if (openFirst) {
      fireEvent.click(await firstCard.findByRole("button", { name: "Edit" }));
      const edit = await screen.findByRole("form", { name: "Edit form" });
      fireEvent.click(within(edit).getByRole("button", { name: "Cancel" }));
    }
    fireEvent.click(await firstCard.findByRole("button", { name: "Delete" }));
    fireEvent.click(
      within(await screen.findByRole("form", { name: "Delete comment" })).getByRole("button", {
        name: "Delete",
      }),
    );
    fireEvent.click(secondCard.getByRole("button", { name: "Reply" }));
    const reply = await screen.findByRole("form", { name: "Reply form" });
    const input = within(reply).getByRole("textbox", { name: "Reply" });
    fireEvent.change(input, { target: { value: "Keep B's draft" } });

    await act(async () => deletion.resolve(undefined));
    await waitFor(() => expect(screen.queryByText("Comment A")).toBeNull());

    expect(screen.getByRole("form", { name: "Reply form" })).toBe(reply);
    expect(input).toBeVisible();
    expect(input).toHaveValue("Keep B's draft");
  },
);

it("keeps each comment's inline draft when another comment opens or closes a form", async () => {
  const adapter = lifecycleAdapter({ getRootComments: async () => rootResult([first, second]) });
  render(
    <ThreadSpool adapter={adapter} discussionId="discussion" config={{ allowAnonymous: true }} />,
  );
  const main = screen.getByRole("textbox", { name: "Comment text" });
  fireEvent.change(main, { target: { value: "Independent main draft" } });
  await screen.findByText("Comment A");
  const firstCard = card("Comment A");
  const secondCard = card("Comment B");
  fireEvent.click(firstCard.getByRole("button", { name: "Reply" }));
  const reply = await firstCard.findByRole("textbox", { name: "Reply" });
  fireEvent.change(reply, { target: { value: "Keep A's reply" } });
  fireEvent.click(await secondCard.findByRole("button", { name: "Edit" }));
  const edit = await secondCard.findByRole("form", { name: "Edit form" });
  fireEvent.change(within(edit).getByRole("textbox"), { target: { value: "Keep B's edit" } });

  // Opening B's form neither closed A's nor dropped either draft.
  expect(reply).toBeVisible();
  expect(reply).toHaveValue("Keep A's reply");

  fireEvent.click(firstCard.getByRole("button", { name: "Cancel" }));
  await waitFor(() => expect(reply).not.toBeInTheDocument());
  expect(within(edit).getByRole("textbox")).toHaveValue("Keep B's edit");
  fireEvent.click(firstCard.getByRole("button", { name: "Reply" }));
  expect(await firstCard.findByRole("textbox", { name: "Reply" })).toHaveValue("");
  expect(secondCard.getByRole("form", { name: "Edit form" })).toBe(edit);
  expect(main).toHaveValue("Independent main draft");
});

it("keeps B's newer reply when A's submitted reply completes", async () => {
  const creation = deferred<CreatedComment>();
  const adapter = lifecycleAdapter({
    getRootComments: async () => rootResult([first, second]),
    create: vi.fn(() => creation.promise),
  });
  render(
    <ThreadSpool adapter={adapter} discussionId="discussion" config={{ allowAnonymous: true }} />,
  );
  await screen.findByText("Comment A");
  fireEvent.click(card("Comment A").getByRole("button", { name: "Reply" }));
  const firstFormElement = await screen.findByRole("form", { name: "Reply form" });
  const firstForm = within(firstFormElement);
  fireEvent.change(firstForm.getByRole("textbox", { name: "Reply" }), {
    target: { value: "A's submitted reply" },
  });
  fireEvent.change(firstForm.getByRole("textbox", { name: "Name" }), {
    target: { value: "Guest" },
  });
  await act(async () => {
    fireEvent.submit(firstFormElement);
  });
  expect(adapter.create).toHaveBeenCalledWith(
    expect.objectContaining({ draft: expect.objectContaining({ parentId: "a" }) }),
  );

  vi.useFakeTimers();
  try {
    fireEvent.click(card("Comment B").getByRole("button", { name: "Reply" }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(50);
    });
    const secondForm = card("Comment B").getByRole("form", { name: "Reply form" });
    const input = within(secondForm).getByRole("textbox", { name: "Reply" });
    fireEvent.change(input, { target: { value: "Keep B's draft" } });
    await act(async () => {
      creation.resolve({ comment: replyOne.comment });
      await vi.advanceTimersByTimeAsync(1500);
    });
    expect(card("Comment B").getByRole("form", { name: "Reply form" })).toBe(secondForm);
    expect(input).toHaveValue("Keep B's draft");
    expect(input).toBeEnabled();
  } finally {
    vi.useRealTimers();
  }
});

it("reopens a just-saved edit with the saved text and keeps it open", async () => {
  let current = first;
  const adapter = lifecycleAdapter({
    getRootComments: async () => rootResult([current]),
    update: vi.fn(async ({ draft }) => {
      current = { ...current, comment: { ...current.comment, body: draft.body } };
      return { comment: current.comment };
    }),
  });
  render(<ThreadSpool adapter={adapter} discussionId="discussion" />);
  await screen.findByText("Comment A");
  const firstCard = card("Comment A");
  fireEvent.click(await firstCard.findByRole("button", { name: "Edit" }));
  const originalForm = await firstCard.findByRole("form", { name: "Edit form" });
  fireEvent.change(within(originalForm).getByRole("textbox"), {
    target: { value: "Saved source" },
  });

  await act(async () => {
    fireEvent.submit(originalForm);
  });
  // Completion closes the form in the same commit; nothing is left to cancel.
  await waitFor(() => expect(firstCard.queryByRole("form", { name: "Edit form" })).toBeNull());
  fireEvent.click(firstCard.getByRole("button", { name: "Edit" }));

  const reopened = await firstCard.findByRole("form", { name: "Edit form" });
  expect(within(reopened).getByRole("textbox")).toBeEnabled();
  expect(within(reopened).getByRole("textbox")).toHaveValue("Saved source");
  expect(reopened).not.toBe(originalForm);
  // No deferred close can reach a form opened after the write.
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 50));
  });
  expect(firstCard.getByRole("form", { name: "Edit form" })).toBe(reopened);
});

type InlineKind = "edit" | "reply";

it.each<InlineKind>(["edit", "reply"])(
  "starts a fresh %s draft when cancelled and reopened",
  async (kind) => {
    const adapter = lifecycleAdapter({ getRootComments: async () => rootResult([first]) });
    render(
      <ThreadSpool adapter={adapter} discussionId="discussion" config={{ allowAnonymous: true }} />,
    );
    await screen.findByText("Comment A");
    const firstCard = card("Comment A");
    const action = kind === "edit" ? "Edit" : "Reply";
    const formName = kind === "edit" ? "Edit form" : "Reply form";
    const inputName = kind === "edit" ? "Edit your comment" : "Reply";
    fireEvent.click(await firstCard.findByRole("button", { name: action }));
    const originalForm = await firstCard.findByRole("form", { name: formName });
    fireEvent.change(within(originalForm).getByRole("textbox", { name: inputName }), {
      target: { value: "Discard cancelled input" },
    });

    fireEvent.click(within(originalForm).getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(originalForm).not.toBeInTheDocument());
    fireEvent.click(firstCard.getByRole("button", { name: action }));
    const reopened = firstCard.getByRole("form", { name: formName });
    expect(within(reopened).getByRole("textbox", { name: inputName })).toHaveValue(
      kind === "edit" ? "Comment A" : "",
    );
    expect(reopened).not.toBe(originalForm);
  },
);

it.each(["Reply", "Edit", "Delete"])(
  "offers only the timestamp in the footer while the %s form is open",
  async (action) => {
    const adapter = lifecycleAdapter({ getRootComments: async () => rootResult([first, second]) });
    render(
      <ThreadSpool adapter={adapter} discussionId="discussion" config={{ allowAnonymous: true }} />,
    );
    await screen.findByText("Comment A");
    const firstCard = card("Comment A");
    fireEvent.click(await firstCard.findByRole("button", { name: action }));
    const form = firstCard.getByRole("form");

    // Every button left on the card belongs to the form.
    for (const button of firstCard.getAllByRole("button")) expect(form).toContainElement(button);
    expect(form.parentElement!.querySelector("time")).toBeInTheDocument();
    expect(card("Comment B").getByRole("button", { name: action })).toBeEnabled();

    fireEvent.click(within(form).getByRole("button", { name: "Cancel" }));
    for (const name of ["Reply", "Edit", "Delete"]) {
      expect(firstCard.getByRole("button", { name })).toBeEnabled();
    }
    expect(firstCard.getByRole("button", { name: action })).toHaveFocus();
  },
);

it.each(["reply", "delete"] as const)(
  "places the %s form after the comment's footer",
  async (kind) => {
    const adapter = lifecycleAdapter({ getRootComments: async () => rootResult([first]) });
    const { container } = render(
      <ThreadSpool adapter={adapter} discussionId="discussion" config={{ allowAnonymous: true }} />,
    );
    await screen.findByText("Comment A");
    const firstCard = card("Comment A");
    const action = { reply: "Reply", delete: "Delete" }[kind];
    const time = container.querySelector(".thread-spool-comment time");
    fireEvent.click(await firstCard.findByRole("button", { name: action }));
    const form = firstCard.getByRole("form");
    expect(time!.compareDocumentPosition(form)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  },
);

it("edits in place, with the form where the text was and the footer below it", async () => {
  const adapter = lifecycleAdapter({ getRootComments: async () => rootResult([first]) });
  const { container } = render(
    <ThreadSpool adapter={adapter} discussionId="discussion" config={{ allowAnonymous: true }} />,
  );
  await screen.findByText("Comment A");
  const firstCard = card("Comment A");
  const text = () => container.querySelector(".thread-spool-comment .thread-spool-prose");
  const time = container.querySelector(".thread-spool-comment time");
  fireEvent.click(await firstCard.findByRole("button", { name: "Edit" }));
  const form = firstCard.getByRole("form");
  expect(text()).not.toBeInTheDocument();
  expect(time!.compareDocumentPosition(form)).toBe(Node.DOCUMENT_POSITION_PRECEDING);

  fireEvent.click(within(form).getByRole("button", { name: "Cancel" }));
  expect(text()).toHaveTextContent("Comment A");
  expect(time).toBeInTheDocument();
});

it.each([
  { action: "Reply", unchanged: "", written: "Half a reply" },
  { action: "Edit", unchanged: "Comment A", written: "Half an edit" },
])(
  "keeps a written $action through Escape and closes an untouched one",
  async ({ action, unchanged, written }) => {
    const adapter = lifecycleAdapter({ getRootComments: async () => rootResult([first]) });
    render(
      <ThreadSpool adapter={adapter} discussionId="discussion" config={{ allowAnonymous: true }} />,
    );
    await screen.findByText("Comment A");
    const firstCard = card("Comment A");
    fireEvent.click(await firstCard.findByRole("button", { name: action }));
    const form = firstCard.getByRole("form");
    const input = within(form).getByRole("textbox", { name: /Reply|Edit your comment/ });

    fireEvent.change(input, { target: { value: written } });
    fireEvent.keyDown(input, { key: "Escape" });
    expect(firstCard.getByRole("form")).toBe(form);
    expect(input).toHaveValue(written);

    fireEvent.change(input, { target: { value: unchanged } });
    fireEvent.keyDown(input, { key: "Escape" });
    expect(firstCard.queryByRole("form")).toBeNull();
    expect(firstCard.getByRole("button", { name: action })).toHaveFocus();
  },
);

it.each(["reply", "edit", "delete"] as const)(
  "keeps a pending %s open, with no way to another form",
  async (kind) => {
    const pending = deferred<void>();
    const adapter = lifecycleAdapter({
      // The card stays, to model a refresh that has not reflected a deletion yet.
      getRootComments: async () => rootResult([first]),
      create: vi.fn(() => pending.promise.then(() => ({ comment: replyOne.comment }))),
      update: vi.fn(() => pending.promise.then(() => ({ comment: first.comment }))),
      delete: vi.fn(() => pending.promise.then(() => undefined)),
    });
    render(
      <ThreadSpool adapter={adapter} discussionId="discussion" config={{ allowAnonymous: true }} />,
    );
    await screen.findByText("Comment A");
    const firstCard = card("Comment A");
    const action = { reply: "Reply", edit: "Edit", delete: "Delete" }[kind];
    fireEvent.click(await firstCard.findByRole("button", { name: action }));
    const form = firstCard.getByRole("form");
    if (kind !== "delete") {
      fireEvent.change(within(form).getByRole("textbox", { name: /Reply|Edit your comment/ }), {
        target: { value: "Submitted input" },
      });
    }
    if (kind === "reply") {
      fireEvent.change(within(form).getByRole("textbox", { name: "Name" }), {
        target: { value: "Guest" },
      });
    }
    await act(async () => {
      fireEvent.submit(form);
    });

    await waitFor(() => expect(form).toHaveAttribute("aria-busy", "true"));
    expect(within(form).getByRole("button", { name: "Cancel" })).toBeDisabled();
    // Not cancelled: the form does nothing with the key, so the host still has it.
    expect(fireEvent.keyDown(form, { key: "Escape" })).toBe(true);
    expect(firstCard.getByRole("form")).toBe(form);
    for (const button of firstCard.getAllByRole("button")) expect(form).toContainElement(button);

    await act(async () => pending.resolve());
    await waitFor(() => expect(firstCard.queryByRole("form")).toBeNull());
    expect(firstCard.getByRole("button", { name: action })).toBeEnabled();
  },
);

it("returns focus to the trigger when an inline form closes", async () => {
  const adapter = lifecycleAdapter({ getRootComments: async () => rootResult([first]) });
  render(
    <ThreadSpool adapter={adapter} discussionId="discussion" config={{ allowAnonymous: true }} />,
  );
  await screen.findByText("Comment A");
  const firstCard = card("Comment A");

  fireEvent.click(firstCard.getByRole("button", { name: "Reply" }));
  const replyForm = await firstCard.findByRole("form", { name: "Reply form" });
  // No transition to wait out: the composer is focused in the commit that mounts it.
  expect(within(replyForm).getByRole("textbox", { name: "Reply" })).toHaveFocus();

  fireEvent.click(within(replyForm).getByRole("button", { name: "Cancel" }));
  await waitFor(() => expect(firstCard.getByRole("button", { name: "Reply" })).toHaveFocus());

  // Escape is the keyboard close, and it lands on the same trigger.
  fireEvent.click(firstCard.getByRole("button", { name: "Edit" }));
  const editForm = await firstCard.findByRole("form", { name: "Edit form" });
  fireEvent.keyDown(within(editForm).getByRole("textbox"), { key: "Escape" });
  await waitFor(() => expect(firstCard.getByRole("button", { name: "Edit" })).toHaveFocus());
});

it("returns focus to the trigger after a successful edit", async () => {
  let current = first;
  const adapter = lifecycleAdapter({
    getRootComments: async () => rootResult([current]),
    update: vi.fn(async ({ draft }) => {
      current = { ...current, comment: { ...current.comment, body: draft.body } };
      return { comment: current.comment };
    }),
  });
  render(<ThreadSpool adapter={adapter} discussionId="discussion" />);
  await screen.findByText("Comment A");
  const firstCard = card("Comment A");
  fireEvent.click(await firstCard.findByRole("button", { name: "Edit" }));
  const form = await firstCard.findByRole("form", { name: "Edit form" });
  fireEvent.change(within(form).getByRole("textbox"), { target: { value: "Edited body" } });

  await act(async () => {
    fireEvent.submit(form);
  });
  await waitFor(() => expect(firstCard.queryByRole("form", { name: "Edit form" })).toBeNull());
  expect(document.querySelector("[data-status]")).toBeNull();
  expect(firstCard.getByRole("button", { name: "Edit" })).toHaveFocus();
});

it("does not rerender another comment's content when a local form opens or closes", async () => {
  const adapter = lifecycleAdapter({ getRootComments: async () => rootResult([first, second]) });
  const rendered: string[] = [];
  function Content({ comment }: { comment: CommentView["comment"] }) {
    rendered.push(comment.id);
    return <p>{comment.body.source.value}</p>;
  }
  render(
    <ThreadSpool
      adapter={adapter}
      discussionId="discussion"
      config={{ allowAnonymous: true }}
      components={{ CommentContent: Content }}
    />,
  );
  await screen.findByText("Comment A");
  const firstCard = card("Comment A");
  await firstCard.findByRole("button", { name: "Edit" });
  rendered.length = 0;
  fireEvent.click(firstCard.getByRole("button", { name: "Reply" }));
  const form = await firstCard.findByRole("form", { name: "Reply form" });
  fireEvent.click(within(form).getByRole("button", { name: "Cancel" }));
  await waitFor(() => expect(form).not.toBeInTheDocument());
  // The opened card's own content does re-render, so an empty record cannot pass this.
  expect(rendered).toContain("a");
  expect(rendered).not.toContain("b");
});
