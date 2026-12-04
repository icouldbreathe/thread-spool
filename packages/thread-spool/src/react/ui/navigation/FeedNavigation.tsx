import styles from "./navigation.module.css";
import IconArrowLeft from "@/react/ui/primitives/icons/IconArrowLeft";
import IconArrowRight from "@/react/ui/primitives/icons/IconArrowRight";
import IconSort from "@/react/ui/primitives/icons/IconSort";
import { memo, useState } from "react";
import type { CommentSortBy } from "@/core/adapter";
import type { CommentSortOption } from "@/core/config";
import { THREAD_SPOOL_DEFAULTS } from "@/core/defaults";
import { joinClasses } from "../utils/classNames";
import LoadingIndicator from "../primitives/LoadingIndicator";

/**
 * The pager sizes the stylesheet picks between. A slot is a page or a gap:
 * first, last, two gaps, and the current page with as many neighbours as fit.
 */
const PAGE_TIERS = [5, 7, 9, 11];
/** From here on page buttons are visibly wider, so each tier holds fewer. */
const LONG_PAGE_NUMBER = 1000;

/** The control whose choice is still loading. */
export type PendingChange = "sort" | "page";

interface Props {
  /**
   * The orders on offer, picked from a button that shows the current one. One
   * leaves nothing to choose, so no control is drawn.
   */
  sortOptions?: readonly CommentSortOption[];
  /** The value of the selected order. */
  sortBy: CommentSortBy;
  /** Called with the order the reader picks, which also sends them back to page 1. */
  setSortBy: (sortBy: CommentSortBy) => void;
  /** The current page, counted from 1. */
  page: number;
  /** Called with the page the reader picks. */
  setPage: (page: number) => void;
  /** How many pages there are. Without it the current page is written out between the arrows. */
  totalPages?: number;
  /** Whether a page follows this one. Defaults to whether the current page is before the last. */
  hasNextPage?: boolean;
  /** The element scrolled into view after the reader changes order or page. Null scrolls nothing. */
  scrollToTopRef: React.RefObject<HTMLElement | null> | null;
  /**
   * Set while the order or page the reader picked is loading. The sort icon or the
   * current page carries the busy mark in its place, the way a commit button
   * carries its own pending write.
   */
  pending?: PendingChange;
  /** Layout hooks for the surface that places the navigation. */
  className?: string;
}

export default function FeedNavigation({
  sortOptions = THREAD_SPOOL_DEFAULTS.sortOptions,
  sortBy,
  setSortBy,
  page,
  setPage,
  totalPages,
  hasNextPage = totalPages !== undefined && page < totalPages,
  scrollToTopRef,
  pending,
  className,
}: Props) {
  const scrollToTop = () => {
    // No behavior: the scroll follows the host's scroll-behavior.
    scrollToTopRef?.current?.scrollIntoView({ block: "start", inline: "start" });
  };

  const chooseSort = (value: CommentSortBy) => {
    setSortBy(value);
    setPage(1);
    scrollToTop();
  };

  const showSort = sortOptions.length > 1;
  // One page leaves nowhere to go. A reader on a later page keeps the pager to
  // step back with, even once the total says there is only one.
  const hasPages = page > 1 || (totalPages === undefined ? hasNextPage : totalPages > 1);
  // While a choice loads, the page is the new one but the rest still describes the
  // old one, so the pager stays or stays away as it was.
  const [settledPager, setSettledPager] = useState(hasPages);
  if (!pending && settledPager !== hasPages) setSettledPager(hasPages);
  const showPager = pending ? settledPager : hasPages;
  if (!showSort && !showPager) return null;

  const pages = getPageItems(page, totalPages);

  return (
    // A role rather than a <nav>, so a host's nav styles cannot reach it.
    <div
      role="navigation"
      className={joinClasses(styles.navigation, className)}
      aria-label="Comment navigation"
    >
      {/* The platform's own select, unseen over the icon: its keyboard, screen
          reader and touch behaviour come with it. */}
      {showSort && (
        <span className={styles.sortMenu}>
          <span className={styles.sortGlyph} data-busy={pending === "sort" || undefined}>
            <Busy busy={pending === "sort"}>
              <IconSortMemo className={styles.sortIcon} aria-hidden="true" />
            </Busy>
          </span>
          {/* The select announces its own value; this is for the eye. */}
          <span className={styles.sortValue} aria-hidden="true">
            {sortOptions.find((option) => option.value === sortBy)?.label}
          </span>
          <select
            className={styles.sortSelect}
            aria-label="Sort comments"
            value={sortBy}
            onChange={(event) => chooseSort(event.target.value)}
          >
            {sortOptions.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </span>
      )}

      {showPager && (
        <div className={styles.pagination}>
          {/* Not the native attribute: an arrow that reaches an end keeps focus. */}
          <button
            onClick={() => {
              if (page <= 1) return;
              setPage(page - 1);
              scrollToTop();
            }}
            aria-disabled={page <= 1 || undefined}
            className={styles.arrow}
            aria-label="Previous page"
          >
            <IconArrowLeftMemo aria-hidden="true" />
          </button>

          <div className={styles.pages}>
            {pages.map(({ value: p, tiers }, i) =>
              p === "…" ? (
                <span key={`dots-${i}`} className={styles.ellipsis} data-tiers={tiers}>
                  …
                </span>
              ) : (
                <button
                  key={p}
                  onClick={() => {
                    setPage(p);
                    scrollToTop();
                  }}
                  className={styles.page}
                  data-tiers={tiers}
                  aria-current={p === page ? "page" : undefined}
                  data-busy={(pending === "page" && p === page) || undefined}
                >
                  <Busy busy={pending === "page" && p === page}>{p}</Busy>
                </button>
              ),
            )}
            {/* Where numbered buttons do not fit, or there is no total to number
                them from, the current page is written out between the arrows. */}
            <span
              className={styles.counter}
              aria-current="page"
              data-narrow={totalPages === undefined ? undefined : true}
              data-busy={pending === "page" || undefined}
            >
              <Busy busy={pending === "page"}>
                {totalPages === undefined ? (
                  <>
                    Page <b>{page}</b>
                  </>
                ) : (
                  <>
                    <b>{page}</b> of {totalPages}
                  </>
                )}
              </Busy>
            </span>
          </div>

          <button
            onClick={() => {
              if (!hasNextPage) return;
              setPage(page + 1);
              scrollToTop();
            }}
            aria-disabled={!hasNextPage || undefined}
            className={styles.arrow}
            aria-label="Next page"
          >
            <IconArrowRightMemo aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}

/** `tiers` lists the pager sizes that show the item, space separated. */
type PageItem = { value: number | "…"; tiers: string };

/**
 * One list that serves every size: the stylesheet shows the items of the size
 * that fits. A larger size keeps every number of a smaller one, so each page has
 * a single button.
 */
function getPageItems(page: number, totalPages?: number): PageItem[] {
  if (totalPages === undefined) return [];
  const last = Math.max(1, totalPages);
  const sizes = PAGE_TIERS.map((tier) => {
    const slots = last < LONG_PAGE_NUMBER ? tier : Math.max(PAGE_TIERS[0], tier - 2);
    return { tier, numbers: getPageNumbers(page, last, slots) };
  });
  return sizes[sizes.length - 1].numbers.flatMap((value) => {
    const shown = sizes.filter(({ numbers }) => numbers.includes(value));
    const items: PageItem[] = [{ value, tiers: shown.map(({ tier }) => tier).join(" ") }];
    const gapped = shown.filter(
      ({ numbers }) => (numbers[numbers.indexOf(value) + 1] ?? value) > value + 1,
    );
    if (gapped.length > 0)
      items.push({ value: "…", tiers: gapped.map(({ tier }) => tier).join(" ") });
    return items;
  });
}

/**
 * The page numbers to draw in a given number of slots, gaps included. A long
 * range always fills them all, so the arrows and numbers stay put while the
 * reader steps through it.
 */
function getPageNumbers(page: number, last: number, slots: number): number[] {
  const from = (start: number, length: number) => Array.from({ length }, (_, i) => start + i);
  if (last <= slots) return from(1, last);
  // Near either end one gap is enough, and a longer run of numbers fills its place.
  const run = slots - 2;
  if (page < run) return [...from(1, run), last];
  if (page > last - run + 1) return [1, ...from(last - run + 1, run)];
  const neighbours = (slots - 5) / 2;
  return [1, ...from(page - neighbours, 2 * neighbours + 1), last];
}

/**
 * Keeps a control's label in place but unseen while it is busy, so its size and
 * accessible name do not change, and centres the busy mark over it.
 */
function Busy({ busy, children }: { busy: boolean; children: React.ReactNode }) {
  return (
    <>
      <span className={busy ? styles.busyLabel : undefined}>{children}</span>
      {busy && (
        <span className={styles.busyMark}>
          <LoadingIndicator />
        </span>
      )}
    </>
  );
}

const IconArrowLeftMemo = memo(IconArrowLeft);

const IconArrowRightMemo = memo(IconArrowRight);

const IconSortMemo = memo(IconSort);
