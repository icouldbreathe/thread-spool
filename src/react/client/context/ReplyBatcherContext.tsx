import {
  createContext,
  useContext,
  useRef,
  useCallback,
  type ReactNode,
} from "react";
import {
  API_ENDPOINTS,
  isCommentsApiResponse,
  toCommentsApiResponse,
} from "../utils/api";
import type { Comment } from "@/core/types";
import { useApiClient } from "../hooks/useApiClient";

interface CommentsResponse {
  comments: Comment[];
  total_pages: number;
}

interface ReplyBatcherContextValue {
  loadReplies: (
    parentId: string,
    limit: number,
    totalReplies?: number
  ) => Promise<CommentsResponse>;
}

const ReplyBatcherContext = createContext<ReplyBatcherContextValue | null>(
  null
);

export function ReplyBatcherProvider({
  children,
  postId,
}: {
  children: ReactNode;
  postId: string;
}) {
  const { get } = useApiClient();

  // Batching state
  const queue = useRef<Set<string>>(new Set());
  const promises = useRef<
    Map<
      string,
      {
        resolve: (v: CommentsResponse) => void;
        reject: (e: any) => void;
        limit: number;
        totalReplies?: number;
      }[]
    >
  >(new Map());
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flush = useCallback(async () => {
    const parentIds = Array.from(queue.current);
    queue.current.clear();
    timeout.current = null;

    if (parentIds.length === 0) return;

    try {
      let maxLimit = 0;
      parentIds.forEach(id => {
        const handlers = promises.current.get(id);
        if (handlers) {
          handlers.forEach(h => {
            if (h.limit > maxLimit) maxLimit = h.limit;
          });
        }
      });

      // Fallback to 10 if something is wrong, but usually it will be 3 or 10.
      if (maxLimit === 0) maxLimit = 10;

      const queryParams = new URLSearchParams({
        post_slug: postId,
        parent_ids: parentIds.join(","),
        order: "asc",
        limit: String(maxLimit),
      });

      const data = await get(`${API_ENDPOINTS.comments}?${queryParams}`);

      if (!isCommentsApiResponse(data)) {
        throw new Error("Invalid response format");
      }

      const comments = toCommentsApiResponse(data).comments ?? [];
      const commentsByParent: Record<string, Comment[]> = {};
      parentIds.forEach(id => (commentsByParent[id] = []));

      comments.forEach(comment => {
        if (comment.parentId) {
          if (!commentsByParent[comment.parentId])
            commentsByParent[comment.parentId] = [];
          commentsByParent[comment.parentId].push(comment);
        }
      });

      parentIds.forEach(id => {
        const handlers = promises.current.get(id);
        const parentComments = commentsByParent[id] || [];

        if (handlers) {
          handlers.forEach(h => {
            const sliced = parentComments.slice(0, h.limit);

            // Calculate total pages accurately if totalReplies is provided
            let totalPages = 1;
            if (h.totalReplies !== undefined) {
              totalPages = Math.ceil(h.totalReplies / h.limit);
            } else {
              // Fallback to heuristic
              totalPages = parentComments.length > h.limit ? 2 : 1;
            }

            h.resolve({
              comments: sliced,
              total_pages: totalPages,
            });
          });
          promises.current.delete(id);
        }
      });
    } catch (error) {
      parentIds.forEach(id => {
        const handlers = promises.current.get(id);
        if (handlers) {
          handlers.forEach(h => h.reject(error));
          promises.current.delete(id);
        }
      });
    }
  }, [get, postId]);

  const loadReplies = useCallback(
    (
      parentId: string,
      limit: number,
      totalReplies?: number
    ): Promise<CommentsResponse> => {
      return new Promise((resolve, reject) => {
        queue.current.add(parentId);

        if (!promises.current.has(parentId)) {
          promises.current.set(parentId, []);
        }
        promises.current
          .get(parentId)!
          .push({ resolve, reject, limit, totalReplies });

        if (!timeout.current) {
          timeout.current = setTimeout(flush, 50);
        }
      });
    },
    [flush]
  );

  return (
    <ReplyBatcherContext.Provider value={{ loadReplies }}>
      {children}
    </ReplyBatcherContext.Provider>
  );
}

export function useReplyBatcher() {
  const context = useContext(ReplyBatcherContext);
  if (!context) {
    throw new Error(
      "useReplyBatcher must be used within a ReplyBatcherProvider"
    );
  }
  return context;
}
