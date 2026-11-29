import styles from "./navigation.module.css";
import IconArrowLeft from "@/react/ui/primitives/icons/IconArrowLeft";
import IconArrowRight from "@/react/ui/primitives/icons/IconArrowRight";
import { memo } from "react";
import type { CommentSortBy } from "@/core/adapter";
import { joinClasses } from "../utils/classNames";
import { shouldReduceMotion } from "../utils/motion";

/** Lets the page the user just asked for reach the DOM before scrolling to it. */
const SCROLL_SETTLE_MS = 300;

interface Props {
  sortBy: CommentSortBy;
  setSortBy: (sortBy: CommentSortBy) => void;
  page: number;
  setPage: (page: number) => void;
  totalPages?: number;
  hasNextPage?: boolean;
  scrollToTopRef: React.RefObject<HTMLElement | null> | null;
  /** Layout hooks for the surface that places the navigation. */
  className?: string;
}

export default function FeedNavigation({
  sortBy,
  setSortBy,
  page,
  setPage,
  totalPages,
  hasNextPage = totalPages !== undefined && page < totalPages,
  scrollToTopRef,
  className,
}: Props) {
  const getPageNumbers = () => {
    const delta = 2; // how many pages to show around current page
    const range: (number | string)[] = [];
    const rangeWithDots: (number | string)[] = [];

    for (let i = 1; i <= (totalPages === undefined ? 0 : Math.max(1, totalPages)); i++) {
      if (i === 1 || i === totalPages || (i >= page - delta && i <= page + delta)) {
        range.push(i);
      }
    }

    let prev: number | undefined;
    for (const i of range) {
      if (prev) {
        if (typeof i === "number" && i - prev > 1) rangeWithDots.push("…");
      }
      rangeWithDots.push(i);
      if (typeof i === "number") prev = i;
    }

    return rangeWithDots;
  };

  const scrollToTop = () => {
    if (scrollToTopRef === null || scrollToTopRef.current === null) return;
    setTimeout(() => {
      scrollToTopRef?.current?.scrollIntoView({
        behavior: shouldReduceMotion() ? "auto" : "smooth",
        block: "start",
        inline: "start",
      });
    }, SCROLL_SETTLE_MS);
  };

  const pages = getPageNumbers();

  return (
    <nav className={joinClasses(styles.navigation, className)} aria-label="Comment navigation">
      <div className={styles.sort}>
        <button
          aria-pressed={sortBy === "newest"}
          onClick={() => {
            setSortBy("newest");
            setPage(1);
            scrollToTop();
          }}
        >
          Newest
        </button>
        <button
          aria-pressed={sortBy === "oldest"}
          onClick={() => {
            setSortBy("oldest");
            setPage(1);
            scrollToTop();
          }}
        >
          Oldest
        </button>
      </div>

      <div className={styles.pagination}>
        <button
          onClick={() => {
            setPage(Math.max(1, page - 1));
            scrollToTop();
          }}
          disabled={page <= 1}
          className={styles.arrow}
          aria-label="Previous page"
          role="button"
        >
          <IconArrowLeftMemo aria-label="left arrow" role="img" />
        </button>

        <div className={styles.pages}>
          {totalPages === undefined && <span aria-current="page">Page {page}</span>}
          {pages.map((p, i) =>
            p === "…" ? (
              <span key={`dots-${i}`} className={styles.ellipsis}>
                …
              </span>
            ) : (
              <button
                key={p}
                onClick={() => {
                  if (typeof p === "number") setPage(p);
                  scrollToTop();
                }}
                className={styles.page}
                aria-current={p === page ? "page" : undefined}
              >
                {p}
              </button>
            ),
          )}
        </div>

        <button
          onClick={() => {
            setPage(page + 1);
            scrollToTop();
          }}
          disabled={!hasNextPage}
          className={styles.arrow}
          aria-label="Next page"
          role="button"
        >
          <IconArrowRightMemo aria-label="right arrow" role="img" />
        </button>
      </div>
    </nav>
  );
}

const IconArrowLeftMemo = memo(IconArrowLeft);

const IconArrowRightMemo = memo(IconArrowRight);
