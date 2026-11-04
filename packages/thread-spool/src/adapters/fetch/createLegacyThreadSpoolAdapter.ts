import type {
  ThreadSpoolAdapter,
  ThreadSpoolAdapterCreateInput,
  ThreadSpoolAdapterDeleteInput,
  ThreadSpoolAdapterFirstRepliesBatchInput,
  ThreadSpoolAdapterListInput,
  ThreadSpoolAdapterUpdateInput,
  CommentView,
  CommentPage,
  CommentAuthor,
  ViewerCommentPolicy,
} from "@/core/types";
import { OperationError } from "@/core/errors";
import { handleHttpError } from "./httpErrors";

interface LegacyComment {
  id: string;
  parent_id?: string | null;
  content_markdown: string;
  content_html: string;
  created_at: string;
  updated_at?: string;
  display_name: string;
  avatar_url?: string;
  user_name?: string;
  total_replies?: number;
  authenticated?: string;
}

interface LegacyBaseResponse {
  error?: string;
}

interface LegacyCommentResponse extends LegacyBaseResponse {
  comment: LegacyComment;
}

interface LegacyCommentsResponse extends LegacyBaseResponse {
  comments: LegacyComment[];
  total_pages?: number;
  total?: number;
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
  const requiredStrings = ["id", "content_markdown", "content_html", "created_at", "display_name"];
  const optionalStrings = ["updated_at", "avatar_url", "user_name", "authenticated"];
  return (
    requiredStrings.every((field) => typeof comment[field] === "string") &&
    optionalStrings.every(
      (field) => comment[field] === undefined || typeof comment[field] === "string",
    ) &&
    (comment.parent_id === undefined ||
      comment.parent_id === null ||
      typeof comment.parent_id === "string") &&
    isOptionalCount(comment.total_replies)
  );
}

function isLegacyCommentResponse(data: unknown): data is LegacyCommentResponse {
  if (!isLegacyBaseResponse(data)) return false;
  const response = data as Record<string, unknown>;
  return isLegacyComment(response.comment);
}

function isLegacyCommentsResponse(data: unknown): data is LegacyCommentsResponse {
  if (!isLegacyBaseResponse(data)) return false;
  const response = data as Record<string, unknown>;
  return (
    Array.isArray(response.comments) &&
    response.comments.every(isLegacyComment) &&
    isOptionalCount(response.total_pages) &&
    isOptionalCount(response.total)
  );
}

function isOptionalCount(value: unknown): boolean {
  return (
    value === undefined || (typeof value === "number" && Number.isInteger(value) && value >= 0)
  );
}

function toCommentView(comment: LegacyComment): CommentView {
  const author: CommentAuthor = comment.authenticated
    ? {
        type: "authenticated",
        displayName: comment.display_name,
        identity: {
          provider: comment.authenticated,
          id: comment.user_name || "unknown",
          profileUrl:
            comment.authenticated === "github" && comment.user_name
              ? `https://github.com/${comment.user_name}`
              : undefined,
        },
        avatarUrl: comment.avatar_url,
      }
    : {
        type: "guest",
        displayName: comment.display_name,
      };

  return {
    comment: {
      id: comment.id,
      parentId: comment.parent_id ?? null,
      author,
      body: {
        source: { value: comment.content_markdown, mimeType: "text/markdown" },
        rendered: { value: comment.content_html, mimeType: "text/html" },
      },
      timestamps: {
        createdAt: comment.created_at,
        updatedAt: comment.updated_at,
      },
    },
    directReplyCount: comment.total_replies ?? 0,
  };
}

const COMMENTS_ENDPOINT = "/api/comments";

const DEFAULT_HEADERS = {
  Accept: "application/json",
  "Content-Type": "application/json",
} as const;

export interface CreateLegacyThreadSpoolAdapterOptions {
  endpoint?: string;
  getAuthHeaders?: () => Promise<Record<string, string>> | Record<string, string>;
}

export function createLegacyThreadSpoolAdapter(
  options: CreateLegacyThreadSpoolAdapterOptions = {},
): ThreadSpoolAdapter {
  const endpoint = options.endpoint ?? COMMENTS_ENDPOINT;

  async function request(
    method: "GET" | "POST" | "PUT" | "DELETE",
    input: { url: string; body?: unknown; signal?: AbortSignal },
  ): Promise<unknown> {
    const authHeaders = (await options.getAuthHeaders?.()) ?? {};

    // Construction errors must remain outside connectivity classification.
    // Native Request resolves relative URLs only where the runtime supports it.
    const httpRequest = new Request(input.url, {
      method,
      headers: { ...DEFAULT_HEADERS, ...authHeaders },
      ...(input.body !== undefined ? { body: JSON.stringify(input.body) } : {}),
      signal: input.signal,
    });
    if (!["http:", "https:"].includes(new URL(httpRequest.url).protocol)) {
      throw new Error("Invalid legacy adapter request URL");
    }

    const response = await fetch(httpRequest).catch((error: unknown) => {
      if (input.signal?.aborted) throw error;
      // Native fetch connectivity failures use TypeError; request construction
      // was validated above, outside this network-error mapping.
      if (error instanceof TypeError) {
        throw new OperationError("unavailable", { cause: error });
      }
      throw error;
    });

    if (response.status === 204) {
      return {};
    }

    const contentType = response.headers.get("content-type");
    const isJson = contentType?.includes("application/json");
    let data: unknown;

    if (isJson) {
      try {
        data = await response.json();
      } catch (error) {
        if (input.signal?.aborted) throw error;
        if (!response.ok) handleHttpError(response.status, { parseError: error });
        throw new Error("Invalid JSON response", { cause: error });
      }
    } else {
      const text = await response.text();
      if (!response.ok) {
        data = { body: text };
      } else {
        throw new Error("Expected JSON response but got non-JSON content", {
          cause: { status: response.status },
        });
      }
    }

    if (!response.ok) {
      handleHttpError(response.status, data);
    }

    return data;
  }

  function toCommentPage(data: unknown): CommentPage {
    if (!isLegacyCommentsResponse(data)) {
      throw new Error("Invalid response format");
    }
    return {
      comments: data.comments.map(toCommentView),
      totalPages: data.total_pages || data.total || 1,
      page: 1, // Legacy pagination did not return current page
    };
  }

  return {
    async getViewerCommentPolicy(): Promise<ViewerCommentPolicy> {
      return {
        identity: null,
        canModerate: false,
        editWindowSeconds: 300,
      };
    },

    async list({
      discussionId,
      parentId,
      sortBy,
      page,
      limit,
      signal,
    }: ThreadSpoolAdapterListInput): Promise<CommentPage> {
      const queryParams = new URLSearchParams({
        post_slug: discussionId,
        order: sortBy === "newest" ? "desc" : "asc", // map v2 sortBy to legacy sortOrder
        page: String(page),
        limit: String(limit),
      });
      if (parentId) queryParams.set("parent_id", parentId);

      const data = await request("GET", {
        url: `${endpoint}?${queryParams}`,
        signal,
      });

      const result = toCommentPage(data);
      result.page = page; // Use requested page
      return result;
    },

    async listFirstRepliesBatch({
      discussionId,
      parentIds,
      limit,
      signal,
    }: ThreadSpoolAdapterFirstRepliesBatchInput): Promise<Readonly<Record<string, CommentPage>>> {
      const queryParams = new URLSearchParams({
        post_slug: discussionId,
        parent_ids: parentIds.join(","),
        order: "asc",
        limit: String(limit),
      });

      const data = await request("GET", {
        url: `${endpoint}?${queryParams}`,
        signal,
      });

      const { comments } = toCommentPage(data);
      const commentsByParent: Record<string, CommentView[]> = {};
      parentIds.forEach((id) => (commentsByParent[id] = []));
      comments.forEach((view) => {
        if (view.comment.parentId && commentsByParent[view.comment.parentId]) {
          commentsByParent[view.comment.parentId].push(view);
        }
      });

      const result: Record<string, CommentPage> = {};
      parentIds.forEach((id) => {
        result[id] = { comments: commentsByParent[id] ?? [], totalPages: 1, page: 1 };
      });
      return result;
    },

    async create({
      discussionId,
      draft,
      signal,
    }: ThreadSpoolAdapterCreateInput): Promise<CommentView> {
      const data = await request("POST", {
        url: endpoint,
        body: {
          post_slug: discussionId,
          content_markdown: draft.body.source.value.trim(),
          display_name:
            draft.author.type === "guest" ? draft.author.displayName.trim() : "Authenticated",
          parent_id: draft.parentId ?? null,
        },
        signal,
      });

      if (!isLegacyCommentResponse(data)) {
        throw new Error("Invalid API response format");
      }
      return toCommentView(data.comment);
    },

    async update({
      commentId,
      draft,
      signal,
    }: ThreadSpoolAdapterUpdateInput): Promise<CommentView> {
      const data = await request("PUT", {
        url: endpoint,
        body: { id: commentId, content_markdown: draft.body.source.value.trim() },
        signal,
      });

      if (!isLegacyCommentResponse(data)) {
        throw new Error("Invalid API response format");
      }
      return toCommentView(data.comment);
    },

    async delete({ commentId, signal }: ThreadSpoolAdapterDeleteInput): Promise<void> {
      await request("DELETE", {
        url: endpoint,
        body: { id: commentId },
        signal,
      });
    },
  };
}
