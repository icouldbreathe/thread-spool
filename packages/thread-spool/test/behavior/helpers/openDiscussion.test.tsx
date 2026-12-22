import { expect, it } from "vitest";
import { ThreadSpoolError } from "@/index";
import { alice, bob, openDiscussion } from "./openDiscussion";

const comments = { fromBob: { author: bob, ago: "5m", body: "Hello" } } as const;

it("gets its errors from the library under test, not from a second copy", async () => {
  const { adapter } = await openDiscussion({ comments });

  await expect(
    adapter.getReplies({
      discussionId: "discussion",
      parentId: "comment-fromBob",
      continuation: "not from the adapter",
      limit: 1,
    }),
  ).rejects.toBeInstanceOf(ThreadSpoolError);
});

it("waits for the viewer's permissions, however late they arrive", async () => {
  const { comment } = await openDiscussion({
    comments,
    viewer: { account: alice, moderator: true },
    onRequest: async (operation) => {
      if (operation === "getViewer") await new Promise((resolve) => setTimeout(resolve, 100));
    },
  });

  expect(comment("Hello").actions()).toEqual(["Reply", "Edit", "Delete"]);
});

it("replaces only the permissions a test names", async () => {
  const { comment } = await openDiscussion({
    comments,
    viewer: { account: alice, moderator: true },
    permissions: { canEditAny: false },
  });

  expect(comment("Hello").actions()).toEqual(["Reply", "Delete"]);
});
