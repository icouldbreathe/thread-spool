import { createRef } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import FeedNavigation from "@/react/ui/navigation/FeedNavigation";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("comment navigation", () => {
  it("changes page and scrolls at once, leaving the scroll behaviour to the host", () => {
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

    expect(screen.getByRole("combobox", { name: "Sort comments" })).toHaveValue("newest");
    expect(screen.getByRole("button", { name: "2" })).toHaveAttribute("aria-current", "page");

    fireEvent.click(screen.getByRole("button", { name: "Next page" }));
    expect(setPage).toHaveBeenCalledWith(3);
    expect(scrollIntoView).toHaveBeenCalledWith({ block: "start", inline: "start" });
  });

  it("names the arrow buttons once, keeping their icons out of the tree", () => {
    render(
      <FeedNavigation
        sortBy="newest"
        setSortBy={vi.fn()}
        page={2}
        setPage={vi.fn()}
        totalPages={3}
        scrollToTopRef={null}
      />,
    );

    for (const name of ["Previous page", "Next page"]) {
      const button = screen.getByRole("button", { name });
      expect(button).not.toHaveAttribute("role");
      expect(button.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    }

    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it.each([
    [1, 20, [5, 7, 9, 11]],
    [6, 20, [5, 7, 9, 11]],
    [11, 20, [5, 7, 9, 11]],
    [20, 20, [5, 7, 9, 11]],
    [4998, 5000, [5, 5, 7, 9]],
  ])("fills every pager size on page %i of %i", (page, totalPages, slots) => {
    render(
      <FeedNavigation
        sortBy="newest"
        setSortBy={vi.fn()}
        page={page}
        setPage={vi.fn()}
        totalPages={totalPages}
        scrollToTopRef={null}
      />,
    );

    const current = screen.getByRole("button", { name: String(page) });
    expect(current).toHaveAttribute("aria-current", "page");
    // The current page shows at every size.
    expect(current).toHaveAttribute("data-tiers", "5 7 9 11");

    const row = current.parentElement!;
    expect(
      [5, 7, 9, 11].map((tier) => row.querySelectorAll(`[data-tiers~="${tier}"]`).length),
    ).toEqual(slots);
  });
});

const three = [
  { value: "newest", label: "Newest" },
  { value: "oldest", label: "Oldest" },
  { value: "top", label: "Top" },
];

describe("sort control", () => {
  function draw(sortOptions: typeof three, sortBy = "newest") {
    const setSortBy = vi.fn();
    const setPage = vi.fn();
    const scrollIntoView = vi.fn();
    const target = document.createElement("div");

    target.scrollIntoView = scrollIntoView;

    const view = render(
      <FeedNavigation
        sortOptions={sortOptions}
        sortBy={sortBy}
        setSortBy={setSortBy}
        page={3}
        setPage={setPage}
        totalPages={12}
        scrollToTopRef={{ current: target }}
      />,
    );

    return { ...view, setSortBy, setPage, scrollIntoView };
  }

  it.each([2, 3])("offers %i orders in one list, showing the current one", (count) => {
    const options = three.slice(0, count);
    draw(options, "oldest");
    expect(screen.getByRole("combobox", { name: "Sort comments" })).toHaveValue("oldest");
    expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual(
      options.map((option) => option.label),
    );
    // The current order is written beside the icon, and not announced twice.
    expect(screen.getByText("Oldest", { selector: "[aria-hidden]" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Newest" })).not.toBeInTheDocument();
  });
});

describe("written-out page", () => {
  it.each([
    [12, "3 of 12"],
    [undefined, "Page 3"],
  ])("reads the current page of %s pages as %s", (totalPages, text) => {
    const { container } = render(
      <FeedNavigation
        sortBy="newest"
        setSortBy={vi.fn()}
        page={3}
        setPage={vi.fn()}
        totalPages={totalPages}
        hasNextPage
        scrollToTopRef={null}
      />,
    );

    const counter = container.querySelector('span[aria-current="page"]');
    expect(counter).toHaveTextContent(text);
    // With a total to number them from, the stylesheet keeps it for narrow rows.
    expect(counter?.hasAttribute("data-narrow")).toBe(totalPages !== undefined);
  });
});
