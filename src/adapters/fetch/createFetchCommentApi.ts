import type {
  Comment,
  CommentApi,
  CommentCreateInput,
  CommentDeleteInput,
  CommentFirstRepliesBatchInput,
  CommentListInput,
  CommentListPage,
  CommentUpdateInput,
} from "@/core/types";
import { handleFetchError, handleHttpError, ApiError } from "@/core/errors";

/**
 * DTO shape returned by the legacy `/api/comments` route this adapter
 * targets. Kept private to this module: no other package code should know
 * about `content_markdown`/`display_name`/snake_case fields.
 */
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

interface LegacyBaseResponse {
  error?: string;
}

interface LegacyCommentResponse extends LegacyBaseResponse {
  comment?: LegacyComment;
}

interface LegacyCommentsResponse extends LegacyBaseResponse {
  comments?: LegacyComment[];
  total_pages?: number;
}

function isLegacyBaseResponse(data: unknown): data is LegacyBaseResponse {
  if (typeof data !== "object" || data === null) return false;
  const response = data as Record<string, unknown>;
  return !(
    "error" in response &&
    typeof response.error !== "string" &&
    response.error !== undefined
  );
}

function isLegacyComment(data: unknown): data is LegacyComment {
  if (typeof data !== "object" || data === null) return false;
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

function isLegacyCommentResponse(
  data: unknown
): data is LegacyCommentResponse {
  if (!isLegacyBaseResponse(data)) return false;
  const response = data as Record<string, unknown>;
  return (
    !("comment" in response) ||
    response.comment === undefined ||
    isLegacyComment(response.comment)
  );
}

function isLegacyCommentsResponse(
  data: unknown
): data is LegacyCommentsResponse {
  if (!isLegacyBaseResponse(data)) return false;
  const response = data as Record<string, unknown>;
  if ("comments" in response) {
    return (
      Array.isArray(response.comments) &&
      response.comments.every(isLegacyComment)
    );
  }
  return true;
}

function toComment(comment: LegacyComment): Comment {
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

const COMMENTS_ENDPOINT = "/api/comments";

const DEFAULT_HEADERS = {
  Accept: "application/json",
  "Content-Type": "application/json",
} as const;

export interface CreateFetchCommentApiOptions {
  /** Overrides the default `/api/comments` endpoint. */
  endpoint?: string;
  /**
   * Optional callback invoked before each request to supply extra headers
   * (e.g. an `Authorization` bearer token). The host owns session/auth
   * mechanics; this adapter only forwards whatever headers are returned.
   */
  getAuthHeaders?: () => Promise<Record<string, string>> | Record<string, string>;
}

/**
 * Temporary `CommentApi` implementation targeting the legacy flat-model
 * `/api/comments` REST route. Exists to keep the current backend behavior
 * measurable while `src/react` depends only on the `CommentApi` seam. See
 * docs/architecture/target-library.md ("Temporary adapter") and
 * docs/plans/package-extraction/plan.md (phase 3).
 */
export function createFetchCommentApi(
  options: CreateFetchCommentApiOptions = {}
): CommentApi {
  const endpoint = options.endpoint ?? COMMENTS_ENDPOINT;

  async function request<T>(
    method: "GET" | "POST" | "PUT" | "DELETE",
    input: { url: string; body?: unknown; signal?: AbortSignal }
  ): Promise<T> {
    const authHeaders = (await options.getAuthHeaders?.()) ?? {};

    const response = await fetch(input.url, {
      method,
      headers: {
        ...DEFAULT_HEADERS,
        ...authHeaders,
      },
      ...(input.body !== undefined
        ? { body: JSON.stringify(input.body) }
        : {}),
      signal: input.signal,
    }).catch(handleFetchError);

    if (response.status === 204) {
      return {} as T;
    }

    const contentType = response.headers.get("content-type");
    const isJson = contentType?.includes("application/json");
    let data: unknown;

    if (isJson) {
      try {
        data = await response.json();
      } catch {
        throw new ApiError("Invalid JSON response", response.status);
      }
    } else {
      const text = await response.text();
      if (!response.ok) {
        data = { error: text || `HTTP ERROR: ${response.status}` };
      } else {
        throw new ApiError(
          "Expected JSON response but got non-JSON content",
          response.status
        );
      }
    }

    if (!response.ok) {
      handleHttpError(response.status, data);
    }

    return data as T;
  }

  function toListPage(data: unknown): CommentListPage {
    if (!isLegacyCommentsResponse(data)) {
      throw new Error("Invalid response format");
    }
    return {
      comments: data.comments?.map(toComment) ?? [],
      totalPages: data.total_pages || 1,
    };
  }

  return {
    async list({
      postId,
      parentId,
      sortOrder,
      page,
      limit,
      signal,
    }: CommentListInput): Promise<CommentListPage> {
      const queryParams = new URLSearchParams({
        post_slug: postId,
        order: sortOrder,
        page: String(page),
        limit: String(limit),
      });
      if (parentId) queryParams.set("parent_id", parentId);

      const data = await request<LegacyCommentsResponse>("GET", {
        url: `${endpoint}?${queryParams}`,
        signal,
      });

      return toListPage(data);
    },

    async listFirstRepliesBatch({
      postId,
      parentIds,
      limit,
      signal,
    }: CommentFirstRepliesBatchInput): Promise<
      Readonly<Record<string, CommentListPage>>
    > {
      const queryParams = new URLSearchParams({
        post_slug: postId,
        parent_ids: parentIds.join(","),
        order: "asc",
        limit: String(limit),
      });

      const data = await request<LegacyCommentsResponse>("GET", {
        url: `${endpoint}?${queryParams}`,
        signal,
      });

      const { comments } = toListPage(data);
      const commentsByParent: Record<string, Comment[]> = {};
      parentIds.forEach(id => (commentsByParent[id] = []));
      comments.forEach(comment => {
        if (comment.parentId && commentsByParent[comment.parentId]) {
          commentsByParent[comment.parentId].push(comment);
        }
      });

      const result: Record<string, CommentListPage> = {};
      parentIds.forEach(id => {
        result[id] = { comments: commentsByParent[id] ?? [], totalPages: 1 };
      });
      return result;
    },

    async create({
      postId,
      markdown,
      displayName,
      parentId,
      signal,
    }: CommentCreateInput): Promise<Comment> {
      const data = await request<LegacyCommentResponse>("POST", {
        url: endpoint,
        body: {
          post_slug: postId,
          content_markdown: markdown.trim(),
          display_name: displayName.trim(),
          parent_id: parentId ?? null,
        },
        signal,
      });

      if (!isLegacyCommentResponse(data) || !data.comment) {
        throw new Error("Invalid API response format");
      }
      return toComment(data.comment);
    },

    async update({
      commentId,
      markdown,
      signal,
    }: CommentUpdateInput): Promise<Comment> {
      const data = await request<LegacyCommentResponse>("PUT", {
        url: endpoint,
        body: { id: commentId, content_markdown: markdown.trim() },
        signal,
      });

      if (!isLegacyCommentResponse(data) || !data.comment) {
        throw new Error("Invalid API response format");
      }
      return toComment(data.comment);
    },

    async delete({ commentId, signal }: CommentDeleteInput): Promise<void> {
      await request<LegacyBaseResponse>("DELETE", {
        url: endpoint,
        body: { id: commentId },
        signal,
      });
    },
  };
}
