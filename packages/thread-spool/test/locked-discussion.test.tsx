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

it("invites no first comment to an empty locked discussion", async () => {
  const adapter = lifecycleAdapter({
    getRoots: vi.fn().mockResolvedValue(rootResult([])),
  });
  render(discussion(adapter, true));

  expect(await screen.findByText("No comments yet.")).toBeInTheDocument();
  expect(screen.queryByText("Be the first!")).toBeNull();
});
