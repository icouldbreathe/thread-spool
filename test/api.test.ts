import { describe, expect, it } from "vitest";
import {
  isCommentsApiResponse,
  toComment,
  toCommentsApiResponse,
} from "@/react/client/utils/api";
import { rootComment } from "./fixtures/comments";

describe("legacy comment adapter", () => {
  it("converts a legacy comment before it reaches consumers", () => {
    expect(toComment(rootComment)).toEqual({
      id: "root-1",
      parentId: null,
      markdown: "Root comment",
      html: "<p>Root comment</p>",
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: undefined,
      displayName: "Root Author",
      avatarUrl: "https://example.com/root.png",
      isPostAuthor: true,
      username: "root-author",
      replyCount: 2,
      authProvider: "github",
    });
  });

  it("accepts valid paginated legacy responses and maps every comment", () => {
    const response = { comments: [rootComment], total_pages: 3 };

    expect(isCommentsApiResponse(response)).toBe(true);
    expect(toCommentsApiResponse(response)).toEqual({
      comments: [toComment(rootComment)],
      total_pages: 3,
      error: undefined,
    });
  });

  it("rejects comments missing required legacy fields", () => {
    expect(
      isCommentsApiResponse({
        comments: [{ id: "missing-content" }],
      })
    ).toBe(false);
  });
});
