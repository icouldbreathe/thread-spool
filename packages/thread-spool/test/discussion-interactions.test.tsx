import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { ThreadSpool } from "@/index";
import type { CommentView } from "@/core/types";
import { rootComment, rootResult, replyOne } from "./fixtures/comments";
import { deferred, lifecycleAdapter } from "./helpers/lifecycle";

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
      await screen.findByRole("form", { name: "Edit form" });
    }
    fireEvent.click(await firstCard.findByRole("button", { name: "Delete" }));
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

it("switches the single inline form while preserving the independent main draft", async () => {
  const adapter = lifecycleAdapter({ getRootComments: async () => rootResult([first, second]) });
  render(
    <ThreadSpool adapter={adapter} discussionId="discussion" config={{ allowAnonymous: true }} />,
  );
  const main = screen.getByRole("textbox", { name: "Comment text" });
  fireEvent.change(main, { target: { value: "Independent main draft" } });
  await screen.findByText("Comment A");
  fireEvent.click(card("Comment A").getByRole("button", { name: "Reply" }));
  const reply = await screen.findByRole("textbox", { name: "Reply" });
  fireEvent.change(reply, { target: { value: "Discard this on switching" } });
  fireEvent.click(await card("Comment B").findByRole("button", { name: "Edit" }));
  await screen.findByRole("form", { name: "Edit form" });
  await waitFor(() => expect(reply).not.toBeInTheDocument());
  expect(screen.queryByRole("form", { name: "Reply form" })).toBeNull();
  expect(main).toHaveValue("Independent main draft");

  fireEvent.click(card("Comment A").getByRole("button", { name: "Reply" }));
  expect(await screen.findByRole("textbox", { name: "Reply" })).toHaveValue("");
  expect(screen.queryByRole("form", { name: "Edit form" })).toBeNull();
  expect(main).toHaveValue("Independent main draft");
});

it("keeps B's newer reply when A's submitted reply completes", async () => {
  const creation = deferred<CommentView>();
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
      creation.resolve(replyOne);
      await vi.advanceTimersByTimeAsync(1500);
    });
    expect(card("Comment B").getByRole("form", { name: "Reply form" })).toBe(secondForm);
    expect(input).toHaveValue("Keep B's draft");
    expect(input).toBeEnabled();
  } finally {
    vi.useRealTimers();
  }
});
