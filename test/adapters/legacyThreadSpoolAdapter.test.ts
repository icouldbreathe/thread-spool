import { beforeEach, describe, expect, it, vi } from "vitest";
import { createLegacyThreadSpoolAdapter } from "@/adapters/fetch";
import { AuthError, ValidationError } from "@/core/errors";
import { rootComment, replyOne, replyTwo } from "../fixtures/legacyComments";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("createLegacyThreadSpoolAdapter", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  it("lists a page of root comments against the legacy route and maps to CommentPage", async () => {
    vi.mocked(fetch).mockResolvedValue(
      jsonResponse({ comments: [rootComment], total_pages: 3 })
    );
    const api = createLegacyThreadSpoolAdapter();

    const page = await api.list({
      discussionId: "post-1",
      sortBy: "newest",
      page: 2,
      limit: 5,
    });

    expect(fetch).toHaveBeenCalledWith(
      "/api/comments?post_slug=post-1&order=desc&page=2&limit=5",
      expect.objectContaining({ method: "GET" })
    );
    expect(page).toEqual({
      comments: [
        expect.objectContaining({
          comment: expect.objectContaining({
            id: "root-1",
            body: expect.objectContaining({
              source: { value: "Root comment", mimeType: "text/markdown" },
              rendered: { value: "<p>Root comment</p>", mimeType: "text/html" },
            }),
          }),
          directReplyCount: 2,
        }),
      ],
      page: 2,
      totalPages: 3,
    });
  });

  it("groups a first-replies batch response by parent id and maps to CommentPage", async () => {
    vi.mocked(fetch).mockResolvedValue(
      jsonResponse({ comments: [replyOne, replyTwo], total_pages: 1 })
    );
    const api = createLegacyThreadSpoolAdapter();

    const results = await api.listFirstRepliesBatch({
      discussionId: "post-1",
      parentIds: ["root-1", "root-2"],
      limit: 10,
    });

    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining("parent_ids=root-1%2Croot-2"),
      expect.objectContaining({ method: "GET" })
    );
    expect(results["root-1"]?.comments).toEqual([
      expect.objectContaining({
        comment: expect.objectContaining({ id: "reply-1" }),
        directReplyCount: 0,
      }),
      expect.objectContaining({
        comment: expect.objectContaining({ id: "reply-2" }),
      }),
    ]);
    expect(results["root-1"]?.page).toBe(1);
    expect(results["root-1"]?.totalPages).toBe(1);
    expect(results["root-2"]?.comments).toEqual([]);
  });

  it("creates a comment and maps the returned legacy DTO to CommentView", async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse({ comment: rootComment }));
    const api = createLegacyThreadSpoolAdapter();

    const commentView = await api.create({
      discussionId: "post-1",
      draft: {
        author: { type: "guest", displayName: " Guest " },
        body: {
          source: {
            value: " Hello ",
            mimeType: "text/markdown",
          },
        },
        parentId: null,
      },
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
    expect(commentView.comment.id).toBe("root-1");
    expect(commentView.directReplyCount).toBe(2);
    expect(commentView.comment.body.source.value).toBe("Root comment");
    expect(commentView.comment.body.rendered?.value).toBe("<p>Root comment</p>");
  });

  it("updates a comment via PUT sending extracted draft value", async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse({ comment: rootComment }));
    const api = createLegacyThreadSpoolAdapter();

    const commentView = await api.update({
      commentId: "root-1",
      draft: {
        author: { type: "guest", displayName: "Guest" },
        body: {
          source: {
            value: " Edited ",
            mimeType: "text/markdown",
          },
        },
      },
    });

    expect(fetch).toHaveBeenCalledWith(
      "/api/comments",
      expect.objectContaining({
        method: "PUT",
        body: JSON.stringify({ id: "root-1", content_markdown: "Edited" }),
      })
    );
    expect(commentView.comment.id).toBe("root-1");
  });

  it("deletes a comment via DELETE", async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse({}));
    const api = createLegacyThreadSpoolAdapter();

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
    const api = createLegacyThreadSpoolAdapter({
      getAuthHeaders: () => ({ Authorization: "Bearer token-123" }),
    });

    await api.update({
      commentId: "root-1",
      draft: {
        author: { type: "guest", displayName: "Guest" },
        body: {
          source: {
            value: "Edited",
            mimeType: "text/markdown",
          },
        },
      },
    });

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
    const api = createLegacyThreadSpoolAdapter();

    await expect(
      api.update({
        commentId: "root-1",
        draft: {
          author: { type: "guest", displayName: "Guest" },
          body: {
            source: {
              value: "Edited",
              mimeType: "text/markdown",
            },
          },
        },
      })
    ).rejects.toBeInstanceOf(AuthError);
  });

  it("maps a 400 response to a ValidationError", async () => {
    vi.mocked(fetch).mockResolvedValue(
      jsonResponse({ error: "Comment cannot be empty" }, 400)
    );
    const api = createLegacyThreadSpoolAdapter();

    await expect(
      api.create({
        discussionId: "post-1",
        draft: {
          author: { type: "guest", displayName: "Guest" },
          body: {
            source: {
              value: "",
              mimeType: "text/markdown",
            },
          },
        },
      })
    ).rejects.toBeInstanceOf(ValidationError);
  });
});
