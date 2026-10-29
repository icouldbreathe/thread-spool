/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useContext,
  useRef,
  useCallback,
  type ReactNode,
} from "react";
import type {
  CommentPage,
  ThreadSpoolAdapterFirstRepliesBatchInput,
} from "@/core/types";
import { useThreadSpoolAdapter } from "./ThreadSpoolAdapterContext";

export interface ReplyBatcherContextValue {
  fetchFirstPage: (
    parentId: string,
    limit: number,
    totalReplies?: number
  ) => Promise<CommentPage>;
  loadReplies: (
    parentId: string,
    limit: number,
    totalReplies?: number
  ) => Promise<CommentPage>;
}

const ReplyBatcherContext = createContext<ReplyBatcherContextValue | null>(
  null
);

export interface ReplyBatcherProviderProps {
  children: ReactNode;
  discussionId?: string;
}

export function ReplyBatcherProvider({
  children,
  discussionId = "",
}: ReplyBatcherProviderProps) {
  const adapter = useThreadSpoolAdapter();

  // This provider is keyed with the local discussion subtree. Queued/in-flight
  // work may still serve another query observer after this section leaves:
  // let its original promises settle rather than clearing them on unmount.
  // Batching state
  const queue = useRef<Set<string>>(new Set());
  const promises = useRef<
    Map<
      string,
      {
        resolve: (v: CommentPage) => void;
        reject: (e: unknown) => void;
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

      const input: ThreadSpoolAdapterFirstRepliesBatchInput = {
        discussionId,
        parentIds,
        limit: maxLimit,
      };

      const results = await adapter.listFirstRepliesBatch(input);

      parentIds.forEach(id => {
        const handlers = promises.current.get(id);
        const pageData = results[id];
        const parentComments = pageData?.comments ?? [];

        if (handlers) {
          handlers.forEach(h => {
            const sliced = parentComments.slice(0, h.limit);

            // Calculate total pages accurately if totalReplies is provided
            let totalPages: number;
            if (h.totalReplies !== undefined) {
              totalPages = Math.ceil(h.totalReplies / h.limit);
            } else if (pageData) {
              totalPages = pageData.totalPages;
            } else {
              // Fallback to heuristic
              totalPages = parentComments.length > h.limit ? 2 : 1;
            }

            h.resolve({
              comments: sliced,
              page: pageData?.page ?? 1,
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
  }, [adapter, discussionId]);

  const fetchFirstPage = useCallback(
    (
      parentId: string,
      limit: number,
      totalReplies?: number
    ): Promise<CommentPage> => {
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

  const loadReplies = fetchFirstPage;

  return (
    <ReplyBatcherContext.Provider value={{ fetchFirstPage, loadReplies }}>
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
