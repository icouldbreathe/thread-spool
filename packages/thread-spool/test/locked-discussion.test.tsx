import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import ThreadSpool from "@/react/ThreadSpool";
import type { ThreadSpoolAdapter } from "@/core/types";
import { lifecycleAdapter } from "./helpers/lifecycle";
import { rootResult } from "./fixtures/comments";

afterEach(cleanup);

function discussion(adapter: ThreadSpoolAdapter, locked: boolean) {
  return (
    <ThreadSpool
      adapter={adapter}
      discussionId="discussion"
      config={{ allowAnonymous: true }}
      locked={locked}
    />
  );
}

const composer = () => within(screen.getByRole("form", { name: "Comment form" }));

it("shuts the comment form and offers no Reply, but keeps Edit and Delete", async () => {
  const adapter = lifecycleAdapter();
  render(discussion(adapter, true));
  await screen.findByText("discussion newest 1");

  const text = composer().getByRole("textbox", { name: "Comment text" });
  expect(text).toBeDisabled();
  expect(text).toHaveAttribute("placeholder", "This discussion is locked");
  expect(composer().getByRole("button", { name: "Post" })).toBeDisabled();
  expect(screen.queryByRole("button", { name: "Reply" })).toBeNull();
  // The fixture's viewer moderates, which locking does not change.
  expect((await screen.findAllByRole("button", { name: "Edit" })).length).toBeGreaterThan(0);
  expect(screen.getAllByRole("button", { name: "Delete" }).length).toBeGreaterThan(0);
});

it("says a signed-in viewer is signed in rather than commenting", async () => {
  const adapter = lifecycleAdapter();
  const signedIn = (locked: boolean) => (
    <ThreadSpool
      adapter={adapter}
      session={{ sessionKey: "ada", viewer: { displayName: "Ada" } }}
      discussionId="discussion"
      locked={locked}
    />
  );
  const { rerender } = render(signedIn(false));
  expect(screen.getByText("Commenting as")).toBeInTheDocument();

  rerender(signedIn(true));

  expect(screen.getByText("Signed in as")).toBeInTheDocument();
  expect(screen.queryByText("Commenting as")).toBeNull();
});

it("offers a guest sign-in without saying they are commenting", () => {
  const adapter = lifecycleAdapter();
  const signedOut = (locked: boolean) => (
    <ThreadSpool
      adapter={adapter}
      session={{ sessionKey: null, viewer: null, onSignIn: vi.fn() }}
      discussionId="discussion"
      config={{ allowAnonymous: true }}
      locked={locked}
    />
  );
  const { rerender } = render(signedOut(false));
  expect(screen.getByText("guest", { exact: true })).toBeInTheDocument();

  rerender(signedOut(true));

  expect(screen.queryByText("guest", { exact: true })).toBeNull();
  expect(screen.getByRole("button", { name: /sign in/i })).toBeInTheDocument();
});

it("keeps written text when the discussion locks, and opens again when it unlocks", async () => {
  const adapter = lifecycleAdapter({}, 0);
  const { rerender } = render(discussion(adapter, false));
  await screen.findByText("discussion newest 1");
  fireEvent.change(composer().getByRole("textbox", { name: "Comment text" }), {
    target: { value: "Unfinished comment" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Reply" }));
  const reply = within(await screen.findByRole("form", { name: "Reply form" }));
  fireEvent.change(reply.getByRole("textbox", { name: "Reply" }), {
    target: { value: "Unfinished reply" },
  });

  rerender(discussion(adapter, true));

  for (const [form, name, value] of [
    [composer(), "Comment text", "Unfinished comment"],
    [reply, "Reply", "Unfinished reply"],
  ] as const) {
    const text = form.getByRole("textbox", { name });
    expect(text).toBeDisabled();
    expect(text).toHaveValue(value);
    expect(form.getByText("This discussion is locked")).toBeInTheDocument();
  }
  fireEvent.submit(screen.getByRole("form", { name: "Reply form" }));
  fireEvent.submit(screen.getByRole("form", { name: "Comment form" }));
  expect(adapter.create).not.toHaveBeenCalled();
  fireEvent.click(reply.getByRole("button", { name: "Cancel" }));
  expect(screen.queryByRole("form", { name: "Reply form" })).toBeNull();

  rerender(discussion(adapter, false));
  expect(composer().getByRole("textbox", { name: "Comment text" })).toBeEnabled();
  expect(composer().queryByText("This discussion is locked")).toBeNull();
  expect(screen.getByRole("button", { name: "Reply" })).toBeInTheDocument();
});

it("invites no first comment to an empty locked discussion", async () => {
  const adapter = lifecycleAdapter({
    getRootComments: vi.fn().mockResolvedValue(rootResult([])),
  });
  render(discussion(adapter, true));

  expect(await screen.findByText("No comments yet.")).toBeInTheDocument();
  expect(screen.queryByText("Be the first!")).toBeNull();
});
