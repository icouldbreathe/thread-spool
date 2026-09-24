import { describe, it, expect } from "vitest";
import { createMockCommentApi } from "../playground/mockCommentApi";

describe("createMockCommentApi", () => {
  it("lists top-level comments with pagination and sorting", async () => {
    const api = createMockCommentApi();
    const pageDesc = await api.list({
      postId: "demo-post",
      sortOrder: "desc",
      page: 1,
      limit: 3,
    });

    expect(pageDesc.comments.length).toBe(3);
    expect(pageDesc.totalPages).toBeGreaterThan(1);
    expect(pageDesc.comments[0].parentId).toBeNull();

    const pageAsc = await api.list({
      postId: "demo-post",
      sortOrder: "asc",
      page: 1,
      limit: 3,
    });

    expect(pageAsc.comments[0].id).not.toBe(pageDesc.comments[0].id);
  });

  it("lists replies for a parent comment", async () => {
    const api = createMockCommentApi();
    const result = await api.list({
      postId: "demo-post",
      parentId: "comment-1",
      sortOrder: "asc",
      page: 1,
      limit: 10,
    });

    expect(result.comments.length).toBe(2);
    expect(result.comments[0].parentId).toBe("comment-1");
  });

  it("batches first replies correctly", async () => {
    const api = createMockCommentApi();
    const batch = await api.listFirstRepliesBatch({
      postId: "demo-post",
      parentIds: ["comment-1", "comment-2"],
      limit: 3,
    });

    expect(batch["comment-1"]).toBeDefined();
    expect(batch["comment-1"].comments.length).toBe(2);
    expect(batch["comment-2"]).toBeDefined();
    expect(batch["comment-2"].comments.length).toBe(1);
  });

  it("creates new root comments and replies", async () => {
    const api = createMockCommentApi();
    const newRoot = await api.create({
      postId: "demo-post",
      displayName: "New User",
      markdown: "Hello **world**!",
    });

    expect(newRoot.displayName).toBe("New User");
    expect(newRoot.html).toContain("<strong>world</strong>");
    expect(newRoot.parentId).toBeNull();

    const newReply = await api.create({
      postId: "demo-post",
      displayName: "Reply User",
      markdown: "Replying to comment-1",
      parentId: "comment-1",
    });

    expect(newReply.parentId).toBe("comment-1");

    // Parent comment reply count should have incremented
    const list = await api.list({
      postId: "demo-post",
      sortOrder: "asc",
      page: 1,
      limit: 10,
    });
    const parent = list.comments.find(c => c.id === "comment-1");
    expect(parent?.replyCount).toBe(3);
  });

  it("updates existing comments", async () => {
    const api = createMockCommentApi();
    const updated = await api.update({
      commentId: "comment-1",
      markdown: "Updated content",
    });

    expect(updated.markdown).toBe("Updated content");
    expect(updated.updatedAt).toBeDefined();
  });

  it("deletes comments and decrements parent reply count", async () => {
    const api = createMockCommentApi();
    await api.delete({ commentId: "reply-1-1" });

    const replies = await api.list({
      postId: "demo-post",
      parentId: "comment-1",
      sortOrder: "asc",
      page: 1,
      limit: 10,
    });
    expect(replies.comments.length).toBe(1);

    const list = await api.list({
      postId: "demo-post",
      sortOrder: "asc",
      page: 1,
      limit: 10,
    });
    const parent = list.comments.find(c => c.id === "comment-1");
    expect(parent?.replyCount).toBe(1);
  });

  it("resets to initial state", async () => {
    const api = createMockCommentApi();
    await api.delete({ commentId: "comment-1" });
    api.reset();

    const list = await api.list({
      postId: "demo-post",
      sortOrder: "asc",
      page: 1,
      limit: 10,
    });
    expect(list.comments.some(c => c.id === "comment-1")).toBe(true);
  });
});
