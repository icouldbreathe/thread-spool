import {
  createContext,
  useContext,
  useRef,
  useCallback,
  type ReactNode,
} from "react";
import type { CommentListPage } from "@/core/types";
import { useCommentApi } from "./CommentApiContext";

interface ReplyBatcherContextValue {
  loadReplies: (
    parentId: string,
    limit: number,
    totalReplies?: number
  ) => Promise<CommentListPage>;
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
  const api = useCommentApi();

  // Batching state
  const queue = useRef<Set<string>>(new Set());
  const promises = useRef<
    Map<
      string,
      {
        resolve: (v: CommentListPage) => void;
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

      const results = await api.listFirstRepliesBatch({
        postId,
        parentIds,
        limit: maxLimit,
      });

      parentIds.forEach(id => {
        const handlers = promises.current.get(id);
        const parentComments = results[id]?.comments ?? [];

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
              totalPages,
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
  }, [api, postId]);

  const loadReplies = useCallback(
    (
      parentId: string,
      limit: number,
      totalReplies?: number
    ): Promise<CommentListPage> => {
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
