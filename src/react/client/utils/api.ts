import type {
  BaseApiResponse,
  Comment,
  CommentApiResponse,
  CommentsApiResponse,
} from "@/core/types";

interface LegacyComment {
  id: string;
  parent_id?: string | null;
  content_markdown: string;
  content_html: string;
  created_at: string;
  updated_at?: string;
  display_name: string;
  avatar_url?: string;
  is_author: boolean;
  user_name?: string;
  total_replies: number;
  authenticated?: string;
}

interface LegacyCommentApiResponse extends BaseApiResponse {
  comment?: LegacyComment;
}

interface LegacyCommentsApiResponse extends BaseApiResponse {
  comments?: LegacyComment[];
  total_pages?: number;
}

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

function isLegacyComment(data: unknown): data is LegacyComment {
  if (typeof data !== "object" || data === null) {
    return false;
  }

  const comment = data as Record<string, unknown>;
  const requiredFields: Array<keyof LegacyComment> = [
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
): data is LegacyCommentApiResponse {
  if (!isBaseApiResponse(data)) {
    return false;
  }

  const response = data as Record<string, unknown>;

  return !("comment" in response) ||
    response.comment === undefined ||
    isLegacyComment(response.comment);
}

export function isCommentsApiResponse(
  data: unknown
): data is LegacyCommentsApiResponse {
  if (!isBaseApiResponse(data)) {
    return false;
  }

  const response = data as Record<string, unknown>;

  if ("comments" in response) {
    return (
      Array.isArray(response.comments) &&
      response.comments.every(isLegacyComment)
    );
  }

  return !(
    "total" in response &&
    typeof response.total !== "number" &&
    response.total !== undefined
  );
}

export function toComment(comment: LegacyComment): Comment {
  return {
    id: comment.id,
    parentId: comment.parent_id ?? null,
    markdown: comment.content_markdown,
    html: comment.content_html,
    createdAt: comment.created_at,
    updatedAt: comment.updated_at,
    displayName: comment.display_name,
    avatarUrl: comment.avatar_url,
    isPostAuthor: comment.is_author,
    username: comment.user_name,
    replyCount: comment.total_replies,
    authProvider: comment.authenticated,
  };
}

export function toCommentApiResponse(
  response: LegacyCommentApiResponse
): CommentApiResponse {
  return {
    error: response.error,
    comment: response.comment ? toComment(response.comment) : undefined,
  };
}

export function toCommentsApiResponse(
  response: LegacyCommentsApiResponse
): CommentsApiResponse {
  return {
    error: response.error,
    comments: response.comments?.map(toComment),
    total_pages: response.total_pages,
  };
}
