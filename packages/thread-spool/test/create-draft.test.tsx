import { afterEach, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import ThreadSpool from "@/react/ThreadSpool";
import type { ThreadSpoolSession } from "@/core/types";
import { lifecycleAdapter } from "./helpers/lifecycle";
import { rootComment } from "./fixtures/comments";

afterEach(cleanup);

async function submitRootComment(session: ThreadSpoolSession) {
  const adapter = lifecycleAdapter({
    create: vi.fn(async () => ({ comment: rootComment.comment })),
  });
  render(
    <ThreadSpool
      adapter={adapter}
      discussionId="discussion"
      session={session}
      config={{ allowAnonymous: true }}
    />,
  );

  await screen.findByText("discussion newest 1");

  const form = screen.getByRole("form", { name: "Comment form" });
  fireEvent.change(within(form).getByRole("textbox", { name: "Comment text" }), {
    target: { value: "A new comment" },
  });

  if (session.user === null)
    fireEvent.change(within(form).getByRole("textbox", { name: "Name" }), {
      target: { value: "Visitor" },
    });

  await act(async () => {
    fireEvent.submit(form);
  });

  return adapter.create as ReturnType<typeof vi.fn>;
}

it("sends the guest's name, and no author, when nobody is signed in", async () => {
  const create = await submitRootComment({ sessionKey: null, user: null });
  expect(create).toHaveBeenCalledOnce();

  const { draft } = create.mock.calls[0]![0];
  expect(draft).toEqual({
    parentId: null,
    guestName: "Visitor",
    body: { source: { value: "A new comment", mimeType: "text/markdown" } },
  });
});

it("sends no name and no author when someone is signed in", async () => {
  const create = await submitRootComment({ sessionKey: "ada", user: { displayName: "Ada" } });
  expect(create).toHaveBeenCalledOnce();

  const { draft } = create.mock.calls[0]![0];
  expect(draft).toEqual({
    parentId: null,
    body: { source: { value: "A new comment", mimeType: "text/markdown" } },
  });

  expect("guestName" in draft).toBe(false);
});
