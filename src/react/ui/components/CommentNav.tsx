import IconArrowLeft from "@/react/ui/components/icons/IconArrowLeft";
import IconArrowRight from "@/react/ui/components/icons/IconArrowRight";
import { memo } from "react";
import type { CommentSortBy } from "@/core/types";

interface Props {
  sortBy: CommentSortBy;
  setSortBy: (sortBy: CommentSortBy) => void;
  page: number;
  setPage: (page: number) => void;
  totalPages: number;
  scrollToTopRef: React.RefObject<HTMLElement | null> | null;
}

export default function CommentNav({
  sortBy,
  setSortBy,
  page,
  setPage,
  totalPages,
  scrollToTopRef,
}: Props) {
  const getPageNumbers = () => {
    const delta = 2; // how many pages to show around current page
    const range: (number | string)[] = [];
    const rangeWithDots: (number | string)[] = [];

    for (let i = 1; i <= totalPages; i++) {
      if (
        i === 1 ||
        i === totalPages ||
        (i >= page - delta && i <= page + delta)
      ) {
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
        behavior: "smooth",
        block: "start",
        inline: "start",
      });
    }, 300);
  };

  const pages = getPageNumbers();

  return (
    <nav className="relative my-4 flex flex-col-reverse items-center gap-y-2 sm:flex-row">
      <div className="flex gap-x-4 text-sm sm:text-base">
        <button
          className={
            sortBy === "newest"
              ? "underline decoration-accent decoration-dashed decoration-2 underline-offset-4"
              : "decoration-dashed decoration-2 underline-offset-4 opacity-60 hover:underline"
          }
          onClick={() => {
            setSortBy("newest");
            setPage(1);
            scrollToTop();
          }}
        >
          Newest
        </button>
        <button
          className={
            sortBy === "oldest"
              ? "underline decoration-accent decoration-dashed decoration-2 underline-offset-4"
              : "decoration-dashed decoration-2 underline-offset-4 opacity-60 hover:underline"
          }
          onClick={() => {
            setSortBy("oldest");
            setPage(1);
            scrollToTop();
          }}
        >
          Oldest
        </button>
      </div>

      <div className="flex items-center gap-1 text-sm sm:absolute sm:left-1/2 sm:-translate-x-1/2">
        <button
          onClick={() => {
            setPage(Math.max(1, page - 1));
            scrollToTop();
          }}
          disabled={page <= 1}
          className="flex items-center gap-1 px-2 py-1 hover:text-accent disabled:text-border"
          aria-label="Previous page"
          role="button"
        >
          <IconArrowLeftMemo aria-label="left arrow" role="img" />
        </button>

        <div className="flex items-center gap-1">
          {pages.map((p, i) =>
            p === "…" ? (
              <span key={`dots-${i}`} className="px-1 select-none">
                …
              </span>
            ) : (
              <button
                key={p}
                onClick={() => {
                  setPage(p as number);
                  scrollToTop();
                }}
                className={`rounded-md px-2 py-1 text-sm transition ${p === page
                    ? "font-bold text-accent underline decoration-accent decoration-2 underline-offset-4"
                    : "hover:text-accent"
                  }`}
              >
                {p}
              </button>
            )
          )}
        </div>

        <button
          onClick={() => {
            setPage(Math.min(totalPages, page + 1));
            scrollToTop();
          }}
          disabled={page >= totalPages}
          className="flex items-center gap-1 px-2 py-1 hover:text-accent disabled:text-border"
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
