import { createRef } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import FeedNavigation from "@/react/ui/navigation/FeedNavigation";
import { UI_MOTION } from "@/react/ui/utils/motion";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("comment navigation", () => {
  it.each([false, true])(
    "preserves page navigation and scroll scheduling with reduced motion %s",
    (reduce) => {
      vi.useFakeTimers();
      vi.stubGlobal("matchMedia", vi.fn().mockReturnValue({ matches: reduce }));
      const scrollIntoView = vi.fn();
      const target = document.createElement("div");
      target.scrollIntoView = scrollIntoView;
      const ref = createRef<HTMLDivElement>();
      ref.current = target;
      const setPage = vi.fn();
      render(
        <FeedNavigation
          sortBy="newest"
          setSortBy={vi.fn()}
          page={2}
          setPage={setPage}
          totalPages={12}
          scrollToTopRef={ref}
        />,
      );
      expect(screen.getByRole("button", { name: "Newest" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      expect(screen.getByRole("button", { name: "2" })).toHaveAttribute("aria-current", "page");
      fireEvent.click(screen.getByRole("button", { name: "Next page" }));
      expect(setPage).toHaveBeenCalledWith(3);
      expect(scrollIntoView).not.toHaveBeenCalled();
      act(() => vi.advanceTimersByTime(UI_MOTION.scrollSettle));
      expect(scrollIntoView).toHaveBeenCalledWith({
        behavior: reduce ? "auto" : "smooth",
        block: "start",
        inline: "start",
      });
    },
  );
});
