import type { Comment } from "./comment";

/**
 * A page of comments returned by `CommentApi.list` or, per requested parent,
 * by `CommentApi.listFirstRepliesBatch`.
 *
 * This is a temporary, flat-model shape for strategic refactor 3 (host
 * integration extraction). Strategic refactor 4 replaces the `comments`
 * payload here with the nested v2 `CommentView` model described in
 * docs/decisions/0001-comment-model-v2.md.
 */
export interface CommentListPage {
  comments: Comment[];
  totalPages: number;
}

export interface CommentListInput {
  postId: string;
  /** Omit for top-level (root) comments; supply to list one parent's replies. */
  parentId?: string;
  sortOrder: "asc" | "desc";
  page: number;
  limit: number;
  signal?: AbortSignal;
}

export interface CommentFirstRepliesBatchInput {
  postId: string;
  parentIds: readonly string[];
  limit: number;
  signal?: AbortSignal;
}

export interface CommentCreateInput {
  postId: string;
  markdown: string;
  displayName: string;
  parentId?: string | null;
  signal?: AbortSignal;
}

export interface CommentUpdateInput {
  commentId: string;
  markdown: string;
  signal?: AbortSignal;
}

export interface CommentDeleteInput {
  commentId: string;
  signal?: AbortSignal;
}

/**
 * Host-supplied comments backend seam. The React package depends only on
 * this interface; REST routes, auth tokens, and backend-specific DTOs stay
 * behind an adapter (see `src/adapters/fetch/`) or a test/demo mock.
 *
 * See docs/architecture/integration-contract.md for the normative contract.
 * That document describes the eventual v2 (`CommentView`/`CommentPage`)
 * shape; this interface is the flat-model precursor implemented for
 * strategic refactor 3 and replaced in strategic refactor 4.
 */
export interface CommentApi {
  list(input: CommentListInput): Promise<CommentListPage>;
  listFirstRepliesBatch(
    input: CommentFirstRepliesBatchInput
  ): Promise<Readonly<Record<string, CommentListPage>>>;
  create(input: CommentCreateInput): Promise<Comment>;
  update(input: CommentUpdateInput): Promise<Comment>;
  delete(input: CommentDeleteInput): Promise<void>;
}
