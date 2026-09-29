import { describe, it, expect } from "vitest";
import { createMockThreadSpoolAdapter } from "../playground/mockThreadSpoolAdapter";

describe("createMockThreadSpoolAdapter", () => {
  it("lists top-level comments with pagination and sorting", async () => {
    const api = createMockThreadSpoolAdapter();
    const pageDesc = await api.list({
      discussionId: "demo-post",
      sortBy: "newest",
      page: 1,
      limit: 3,
    });

    expect(pageDesc.comments.length).toBe(3);
    expect(pageDesc.totalPages).toBeGreaterThan(1);
    expect(pageDesc.comments[0].comment.parentId).toBeNull();

    const pageAsc = await api.list({
      discussionId: "demo-post",
      sortBy: "oldest",
      page: 1,
      limit: 3,
    });

    expect(pageAsc.comments[0].comment.id).not.toBe(pageDesc.comments[0].comment.id);
  });

  it("lists replies for a parent comment", async () => {
    const api = createMockThreadSpoolAdapter();
    const result = await api.list({
      discussionId: "demo-post",
      parentId: "comment-1",
      sortBy: "oldest",
      page: 1,
      limit: 10,
    });

    expect(result.comments.length).toBe(2);
    expect(result.comments[0].comment.parentId).toBe("comment-1");
  });

  it("batches first replies correctly", async () => {
    const api = createMockThreadSpoolAdapter();
    const batch = await api.listFirstRepliesBatch({
      discussionId: "demo-post",
      parentIds: ["comment-1", "comment-2"],
      limit: 3,
    });

    expect(batch["comment-1"]).toBeDefined();
    expect(batch["comment-1"].comments.length).toBe(2);
    expect(batch["comment-2"]).toBeDefined();
    expect(batch["comment-2"].comments.length).toBe(1);
  });

  it("creates new root comments and replies", async () => {
    const api = createMockThreadSpoolAdapter();
    const newRoot = await api.create({
      discussionId: "demo-post",
      draft: {
        author: { type: "guest", displayName: "New User" },
        body: {
          source: { value: "Hello **world**!", mimeType: "text/markdown" },
        },
      },
    });

    expect(newRoot.comment.author.displayName).toBe("New User");
    expect(newRoot.comment.body.rendered?.value).toContain("<strong>world</strong>");
    expect(newRoot.comment.parentId).toBeNull();

    const newReply = await api.create({
      discussionId: "demo-post",
      draft: {
        parentId: "comment-1",
        author: { type: "guest", displayName: "Reply User" },
        body: {
          source: { value: "Replying to comment-1", mimeType: "text/markdown" },
        },
      },
    });

    expect(newReply.comment.parentId).toBe("comment-1");

    // Parent comment reply count should have incremented
    const list = await api.list({
      discussionId: "demo-post",
      sortBy: "oldest",
      page: 1,
      limit: 10,
    });
    const parent = list.comments.find(c => c.comment.id === "comment-1");
    expect(parent?.directReplyCount).toBe(3);
  });

  it("updates existing comments", async () => {
    const api = createMockThreadSpoolAdapter();
    const updated = await api.update({
      commentId: "comment-1",
      draft: {
        author: { type: "guest", displayName: "Guest" },
        body: {
          source: { value: "Updated content", mimeType: "text/markdown" },
        },
      },
    });

    expect(updated.comment.body.source.value).toBe("Updated content");
    expect(updated.comment.timestamps.updatedAt).toBeDefined();
  });

  it("deletes comments and decrements parent reply count", async () => {
    const api = createMockThreadSpoolAdapter();
    await api.delete({ commentId: "reply-1-1" });

    const replies = await api.list({
      discussionId: "demo-post",
      parentId: "comment-1",
      sortBy: "oldest",
      page: 1,
      limit: 10,
    });
    expect(replies.comments.length).toBe(1);

    const list = await api.list({
      discussionId: "demo-post",
      sortBy: "oldest",
      page: 1,
      limit: 10,
    });
    const parent = list.comments.find(c => c.comment.id === "comment-1");
    expect(parent?.directReplyCount).toBe(1);
  });

  it("resets to initial state", async () => {
    const api = createMockThreadSpoolAdapter();
    await api.delete({ commentId: "comment-1" });
    api.reset();

    const list = await api.list({
      discussionId: "demo-post",
      sortBy: "oldest",
      page: 1,
      limit: 10,
    });
    expect(list.comments.some(c => c.comment.id === "comment-1")).toBe(true);
  });
});
