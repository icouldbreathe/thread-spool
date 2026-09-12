import type {
  Comment,
  CommentApiResponse,
  CommentsApiResponse,
  BaseApiResponse,
} from "./types";

export const API_ENDPOINTS = {
  comments: "/api/comments",
} as const;

export const API_DEFAULT_HEADERS = {
  Accept: "application/json",
  "Content-Type": "application/json",
} as const;

export interface ApiRequestOptions {
  signal?: AbortSignal;
  token?: string;
}

export function isBaseApiResponse(data: unknown): data is BaseApiResponse {
  if (typeof data !== "object" || data === null) {
    return false;
  }

  const response = data as Record<string, unknown>;

  // Check if error exists and is a string or undefined
  if (
    "error" in response &&
    typeof response.error !== "string" &&
    response.error !== undefined
  ) {
    return false;
  }

  return true;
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

  if ("comment" in response) {
    return response.comment === undefined || isComment(response.comment);
  }

  return true;
}

export function isCommentsApiResponse(
  data: unknown
): data is CommentsApiResponse {
  if (!isBaseApiResponse(data)) {
    return false;
  }

  const response = data as Record<string, unknown>;

  if ("comments" in response) {
    if (!Array.isArray(response.comments)) {
      return false;
    }
    return response.comments.every(comment => isComment(comment));
  }

  if (
    "total" in response &&
    typeof response.total !== "number" &&
    response.total !== undefined
  ) {
    return false;
  }

  return true;
}
