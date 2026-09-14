import type {
  BaseApiResponse,
  Comment,
  CommentApiResponse,
  CommentsApiResponse,
} from "@/core/types";

export const API_ENDPOINTS = {
  comments: "/api/comments",
} as const;

export const API_DEFAULT_HEADERS = {
  Accept: "application/json",
  "Content-Type": "application/json",
} as const;

export function isBaseApiResponse(data: unknown): data is BaseApiResponse {
  if (typeof data !== "object" || data === null) {
    return false;
  }

  const response = data as Record<string, unknown>;

  return !(
    "error" in response &&
    typeof response.error !== "string" &&
    response.error !== undefined
  );
}

export function isComment(data: unknown): data is Comment {
  if (typeof data !== "object" || data === null) {
    return false;
  }

  const comment = data as Record<string, unknown>;
  const requiredFields: Array<keyof Comment> = [
    "id",
    "content_markdown",
    "content_html",
    "created_at",
    "display_name",
  ];

  return requiredFields.every(field => field in comment);
}

export function isCommentApiResponse(
  data: unknown
): data is CommentApiResponse {
  if (!isBaseApiResponse(data)) {
    return false;
  }

  const response = data as Record<string, unknown>;

  return !("comment" in response) ||
    response.comment === undefined ||
    isComment(response.comment);
}

export function isCommentsApiResponse(
  data: unknown
): data is CommentsApiResponse {
  if (!isBaseApiResponse(data)) {
    return false;
  }

  const response = data as Record<string, unknown>;

  if ("comments" in response) {
    return (
      Array.isArray(response.comments) && response.comments.every(isComment)
    );
  }

  return !(
    "total" in response &&
    typeof response.total !== "number" &&
    response.total !== undefined
  );
}
