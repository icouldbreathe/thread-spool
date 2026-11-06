import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { isCancelledError, useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { ThreadSpoolError } from "@/core/errors";
import type { ReplySlice } from "@/core/models/commentTree";
import { useThreadSpoolAdapter } from "../context/ThreadSpoolAdapterContext";
import { useThreadSpoolConfig } from "../context/ThreadSpoolConfigContext";
import { useDiscussionId } from "../context/DiscussionContext";
import { repliesOptions } from "../queries";

interface RepliesOptions {
  parentId: string;
  preview: ReplySlice | null;
  directReplyCount: number;
  active: boolean;
}

interface RevealState {
  identity: { key: string };
  started: boolean;
  visible: number;
  target: number | null;
  pending: boolean;
  failure: { error: unknown } | null;
}

function initialState(key: string, visible: number): RevealState {
  return {
    identity: { key },
    started: false,
    visible,
    target: null,
    pending: false,
    failure: null,
  };
}

// Server coverage is shared; this observer owns reveal intent and branch feedback.
export function useReplies({ parentId, preview, directReplyCount, active }: RepliesOptions) {
  const adapter = useThreadSpoolAdapter();
  const client = useQueryClient();
  const discussionId = useDiscussionId();
  const { replyFetchSize, replyRevealIncrement, commentsStaleTimeMs } = useThreadSpoolConfig();
  const options = repliesOptions(
    adapter,
    discussionId,
    parentId,
    replyFetchSize,
    commentsStaleTimeMs,
  );
  const key = JSON.stringify(options.queryKey);
  const [state, setState] = useState(() => initialState(key, preview?.items.length ?? 0));
  if (state.identity.key !== key) setState(initialState(key, preview?.items.length ?? 0));
  const committedIdentity = useRef(state.identity);
  useLayoutEffect(() => {
    committedIdentity.current = state.identity;
  }, [state.identity]);
  const query = useInfiniteQuery({
    ...options,
    enabled: active,
    subscribed: active && state.started,
    retryOnMount: false,
    throwOnError: false,
  });
  const { error, isError, errorUpdatedAt } = query;

  useEffect(() => {
    if (isError) console.error("Failed to load replies:", error);
  }, [error, isError, errorUpdatedAt]);

  const sequence = query.data?.pages.flatMap((page) => page.items);
  const continuation = query.data?.pages.at(-1)?.continuation;
  const visible = state.started ? state.visible : (preview?.items.length ?? 0);
  const previewCount = Math.min(visible, preview?.items.length ?? 0);
  const useSequence =
    state.started &&
    sequence !== undefined &&
    (sequence.length >= previewCount || continuation === null);
  const source = useSequence ? sequence : (preview?.items ?? []);
  const items = source.slice(0, visible);
  const covered = sequence?.length ?? 0;
  if (
    state.identity.key === key &&
    state.failure !== null &&
    !state.pending &&
    query.data !== undefined &&
    (covered >= (state.target ?? visible) || continuation === null)
  ) {
    // Shared coverage clears obsolete feedback, without adopting its reveal intent.
    setState({ ...state, failure: null, target: null });
  }

  const hasMore =
    state.started && sequence !== undefined
      ? sequence.length > visible || continuation != null
      : preview !== null
        ? preview.continuation !== null
        : directReplyCount > 0;

  async function revealTo(target: number) {
    if (state.pending) return;
    const identity = state.identity;
    const current = () => committedIdentity.current === identity;
    const update = (change: Partial<RevealState>) =>
      setState((previous) =>
        previous.identity === identity ? { ...previous, ...change } : previous,
      );
    update({ started: true, visible, pending: true, target, failure: null });

    const data = () => client.getQueryData(options.queryKey);
    const coverage = () => data()?.pages.reduce((count, page) => count + page.items.length, 0) ?? 0;
    const complete = () => data()?.pages.at(-1)?.continuation === null;

    async function advance() {
      if (coverage() >= target || complete()) return;
      const before = data()?.pages.length ?? 0;
      // A shared refresh may be joined here. Only an appended slice acknowledges
      // a fetch; otherwise recheck coverage and request the still-needed slice.
      await query.fetchNextPage({ cancelRefetch: false, throwOnError: true });
      if (
        current() &&
        (data()?.pages.length ?? 0) <= before &&
        coverage() < target &&
        !complete()
      ) {
        await query.fetchNextPage({ cancelRefetch: false, throwOnError: true });
      }
    }
    try {
      try {
        await advance();
      } catch (failure) {
        if (
          !(failure instanceof ThreadSpoolError) ||
          failure.code !== "invalid-continuation" ||
          !current()
        )
          throw failure;
        // One bounded restart per action. A second error goes to normal retry.
        await query.refetch({ cancelRefetch: false, throwOnError: true });
        if (current()) await advance();
      }
      if (!current()) return;
      const count = coverage();
      const canHandoff = count >= previewCount || complete();
      update({
        visible: canHandoff ? Math.min(target, count) : visible,
        target: count >= target || complete() ? null : target,
        failure: null,
      });
    } catch (failure) {
      if (current() && !isCancelledError(failure)) update({ failure: { error: failure } });
    } finally {
      if (current()) update({ pending: false });
    }
  }

  async function retry() {
    if (state.failure || state.target !== null)
      return revealTo(state.target ?? visible + replyRevealIncrement);
    await query.refetch({ cancelRefetch: false });
  }

  return {
    items,
    hasMore,
    isFetching: state.pending || (state.started && query.isFetching),
    hasError:
      state.failure !== null || (state.started && query.isError && !query.isFetchNextPageError),
    error: state.failure?.error ?? query.error,
    reveal: () => revealTo(items.length + replyRevealIncrement),
    retry,
  };
}
