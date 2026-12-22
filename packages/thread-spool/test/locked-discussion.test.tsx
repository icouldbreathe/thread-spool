import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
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

it("says a signed-in viewer is signed in rather than commenting", async () => {
  const adapter = lifecycleAdapter();
  const signedIn = (locked: boolean) => (
    <ThreadSpool
      adapter={adapter}
      session={{ sessionKey: "ada", user: { displayName: "Ada" } }}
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
      session={{ sessionKey: null, user: null, onSignIn: vi.fn() }}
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

it("invites no first comment to an empty locked discussion", async () => {
  const adapter = lifecycleAdapter({
    getRoots: vi.fn().mockResolvedValue(rootResult([])),
  });
  render(discussion(adapter, true));

  expect(await screen.findByText("No comments yet.")).toBeInTheDocument();
  expect(screen.queryByText("Be the first!")).toBeNull();
});
