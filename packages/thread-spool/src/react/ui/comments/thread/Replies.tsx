import { useCallback, useId, useLayoutEffect, useRef, type RefObject } from "react";
import type { CommentNode, ReplySlice } from "@/core/models/commentTree";
import { useReplies } from "../../../client/hooks/useReplies";
import { useThreadSpoolConfig } from "../../../client/context/ThreadSpoolConfigContext";
import { useDiscussionInteractions } from "../../discussion/DiscussionInteractionContext";
import { getErrorMessage } from "../../feedback/errorMessages";
import ThreadNode from "./ThreadNode";
import type { LineDraw } from "./LineRow";
import { ReplyControlRow } from "./ReplyControlRow";
import { ReplyLoadMore } from "./ReplyLoadMore";
import styles from "./thread.module.css";

interface Props {
  parentId: string;
  preview: ReplySlice | null;
  directReplyCount: number;
  depth: number;
  active: boolean;
  expanded: boolean;
  setExpanded: (value: boolean) => void;
  /** Where this list publishes its action, for the card above it. */
  lineActionRef?: RefObject<(() => void) | null>;
}

const idOf = (node: CommentNode) => (node.kind === "comment" ? node.view.comment.id : node.id);

/** Focuses an element that is not otherwise focusable, until focus leaves it. */
function focusOnce(element: HTMLElement) {
  element.tabIndex = -1;
  element.addEventListener("blur", () => element.removeAttribute("tabindex"), { once: true });
  element.focus({ preventScroll: true });
}

export default function Replies({
  parentId,
  preview,
  directReplyCount,
  depth,
  active,
  expanded,
  setExpanded,
  lineActionRef,
}: Props) {
  const bodyId = useId();
  const { maxIndentationDepth } = useThreadSpoolConfig();
  const {
    items,
    hasMore: moreToLoad,
    isFetching,
    hasError,
    error,
    reveal,
    retry,
  } = useReplies({
    parentId,
    preview,
    directReplyCount,
    active: active && expanded,
  });
  const { postedReplies } = useDiscussionInteractions();
  // Replies posted here that the replies shown do not include yet. They follow the
  // load-more row, where the button already says that others come between.
  const posted = postedReplies.get(parentId);
  const shown = new Set(items.map(idOf));
  const kept = posted ? posted.filter((node) => !shown.has(idOf(node))) : [];
  // A kept reply's own count never updates, and a parent's lags until the refresh
  // settles, so the label counts at least the replies on screen.
  const replyCount = Math.max(directReplyCount, items.length + kept.length);
  // The count includes a posted reply once the refresh has settled, so when no reply
  // beyond those shown and kept is left to load, the button would only repeat them.
  const hasMore =
    moreToLoad && (kept.length === 0 || directReplyCount - items.length - kept.length > 0);

  const listRef = useRef<HTMLUListElement>(null);
  const controlRef = useRef<HTMLButtonElement | null>(null);
  /** The focused load-more or retry button has just left the document. */
  const controlLostFocus = useRef(false);
  const shownCount = useRef(items.length);
  // The cleanup runs while the button is still there to be asked about focus.
  const watchControl = useCallback((button: HTMLButtonElement | null) => {
    if (!button) return;
    controlRef.current = button;
    return () => {
      if (button === document.activeElement) controlLostFocus.current = true;
      controlRef.current = null;
    };
  }, []);
  // Load more and retry replace each other, and the last load removes both. Focus
  // follows to the button now there, or else to the first reply that load showed.
  useLayoutEffect(() => {
    const previousCount = shownCount.current;
    shownCount.current = items.length;
    if (!controlLostFocus.current) return;
    controlLostFocus.current = false;
    if (controlRef.current) {
      controlRef.current.focus({ preventScroll: true });
      return;
    }
    const rows = listRef.current?.children;
    const row = rows?.[Math.min(previousCount, rows.length - 1)];
    const card = row?.querySelector<HTMLElement>(":scope > .thread-spool-comment");
    if (card) focusOnce(card);
  });

  const toggle = useCallback(() => setExpanded(!expanded), [expanded, setExpanded]);
  // With nothing loaded there is nothing to hide, so the line loads instead.
  const lineAction =
    items.length + kept.length > 0
      ? toggle
      : hasError
        ? () => void retry()
        : hasMore
          ? () => void reveal()
          : toggle;

  // No dependency array: the action changes as replies load.
  useLayoutEffect(() => {
    if (lineActionRef) lineActionRef.current = lineAction;
  });

  const indented = depth < maxIndentationDepth;
  if (!items.length && !kept.length && !hasMore && !hasError) return null;

  // The toggle is intermediate while expanded, and the endpoint while collapsed.
  const closesWithLoadMore = hasMore || hasError;
  // Kept replies follow the load-more row, so only the last of them ends the drawing.
  const rowDraw = (last: boolean, closes: boolean): LineDraw | null =>
    indented ? (last && !closes ? "elbow" : "stem elbow") : null;

  return (
    <div className={styles.replies} data-thread-lines={indented ? "true" : undefined}>
      {items.length + kept.length > 0 && (
        <ReplyControlRow
          control="toggle"
          draw={indented ? (expanded ? "stem" : "elbow") : null}
          lineAction={lineActionRef}
        >
          <button
            type="button"
            className={styles.toggle}
            aria-expanded={expanded}
            aria-controls={bodyId}
            onClick={toggle}
          >
            {expanded ? "Hide" : "View"} {replyCount} {replyCount === 1 ? "reply" : "replies"}
          </button>
        </ReplyControlRow>
      )}
      <div id={bodyId} className={styles.repliesBody} hidden={!expanded} aria-busy={isFetching}>
        <ul ref={listRef}>
          {items.map((node, index) => (
            <ThreadNode
              key={idOf(node)}
              node={node}
              depth={depth + 1}
              active={active && expanded}
              draw={rowDraw(index === items.length - 1, closesWithLoadMore || kept.length > 0)}
              parentLineAction={lineActionRef}
            />
          ))}
        </ul>
        {closesWithLoadMore && (
          <ReplyLoadMore
            draw={indented ? (kept.length > 0 ? "stem elbow" : "elbow") : null}
            lineAction={lineActionRef}
            hasMore={hasMore}
            loading={isFetching}
            errorMessage={
              hasError
                ? getErrorMessage(error, "We couldn’t load replies. Please try again.")
                : null
            }
            onLoadMore={() => void reveal()}
            onRetry={() => void retry()}
            controlRef={watchControl}
          />
        )}
        {kept.length > 0 && (
          <ul className={styles.postedList}>
            {kept.map((node, index) => (
              <ThreadNode
                key={idOf(node)}
                node={node}
                depth={depth + 1}
                active={active && expanded}
                draw={rowDraw(index === kept.length - 1, false)}
                parentLineAction={lineActionRef}
              />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
