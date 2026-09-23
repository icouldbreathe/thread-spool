import { beforeEach, describe, expect, it, vi } from "vitest";
import { createFetchCommentApi } from "@/adapters/fetch";
import { AuthError, ValidationError } from "@/core/errors";
import { rootComment, replyOne, replyTwo } from "../fixtures/legacyComments";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("createFetchCommentApi", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  it("lists a page of root comments against the legacy route", async () => {
    vi.mocked(fetch).mockResolvedValue(
      jsonResponse({ comments: [rootComment], total_pages: 3 })
    );
    const api = createFetchCommentApi();

    const page = await api.list({
      postId: "post-1",
      sortOrder: "desc",
      page: 2,
      limit: 5,
    });

    expect(fetch).toHaveBeenCalledWith(
      "/api/comments?post_slug=post-1&order=desc&page=2&limit=5",
      expect.objectContaining({ method: "GET" })
    );
    expect(page).toEqual({
      comments: [expect.objectContaining({ id: "root-1" })],
      totalPages: 3,
    });
  });

  it("groups a first-replies batch response by parent id", async () => {
    vi.mocked(fetch).mockResolvedValue(
      jsonResponse({ comments: [replyOne, replyTwo], total_pages: 1 })
    );
    const api = createFetchCommentApi();

    const results = await api.listFirstRepliesBatch({
      postId: "post-1",
      parentIds: ["root-1", "root-2"],
      limit: 10,
    });

    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining("parent_ids=root-1%2Croot-2"),
      expect.objectContaining({ method: "GET" })
    );
    expect(results["root-1"]?.comments).toEqual([
      expect.objectContaining({ id: "reply-1" }),
      expect.objectContaining({ id: "reply-2" }),
    ]);
    expect(results["root-2"]?.comments).toEqual([]);
  });

  it("creates a comment and maps the returned legacy DTO", async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse({ comment: rootComment }));
    const api = createFetchCommentApi();

    const comment = await api.create({
      postId: "post-1",
      markdown: " Hello ",
      displayName: " Guest ",
    });

    expect(fetch).toHaveBeenCalledWith(
      "/api/comments",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          post_slug: "post-1",
          content_markdown: "Hello",
          display_name: "Guest",
          parent_id: null,
        }),
      })
    );
    expect(comment.id).toBe("root-1");
  });

  it("updates a comment via PUT", async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse({ comment: rootComment }));
    const api = createFetchCommentApi();

    await api.update({ commentId: "root-1", markdown: "Edited" });

    expect(fetch).toHaveBeenCalledWith(
      "/api/comments",
      expect.objectContaining({
        method: "PUT",
        body: JSON.stringify({ id: "root-1", content_markdown: "Edited" }),
      })
    );
  });

  it("deletes a comment via DELETE", async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse({}));
    const api = createFetchCommentApi();

    await api.delete({ commentId: "root-1" });

    expect(fetch).toHaveBeenCalledWith(
      "/api/comments",
      expect.objectContaining({
        method: "DELETE",
        body: JSON.stringify({ id: "root-1" }),
      })
    );
  });

  it("forwards auth headers from getAuthHeaders", async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse({ comment: rootComment }));
    const api = createFetchCommentApi({
      getAuthHeaders: () => ({ Authorization: "Bearer token-123" }),
    });

    await api.update({ commentId: "root-1", markdown: "Edited" });

    expect(fetch).toHaveBeenCalledWith(
      "/api/comments",
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: "Bearer token-123" }),
      })
    );
  });

  it("maps a 401 response to an AuthError", async () => {
    vi.mocked(fetch).mockResolvedValue(
      jsonResponse({ error: "Unauthorized" }, 401)
    );
    const api = createFetchCommentApi();

    await expect(
      api.update({ commentId: "root-1", markdown: "Edited" })
    ).rejects.toBeInstanceOf(AuthError);
  });

  it("maps a 400 response to a ValidationError", async () => {
    vi.mocked(fetch).mockResolvedValue(
      jsonResponse({ error: "Comment cannot be empty" }, 400)
    );
    const api = createFetchCommentApi();

    await expect(
      api.create({ postId: "post-1", markdown: "", displayName: "Guest" })
    ).rejects.toBeInstanceOf(ValidationError);
  });
});
