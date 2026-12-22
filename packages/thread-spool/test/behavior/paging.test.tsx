import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { held } from "./helpers/held";
import { alice, bob, openDiscussion, type ThreadSpec } from "./helpers/openDiscussion";

const moderator = { account: alice, moderator: true };
const perPage = (commentsPerPage: number) => ({ commentsPerPage });

/** Comments called Comment 1, Comment 2 and so on, newest first. */
const comments = (count: number): Record<string, ThreadSpec> =>
  Object.fromEntries(
    Array.from({ length: count }, (_, index) => [
      `c${index + 1}`,
      { author: bob, ago: `${index + 1}m`, body: `Comment ${index + 1}` },
    ]),
  );

/** The numbers of the comments on screen, in order. */
const shown = () =>
  screen.queryAllByText(/^Comment \d+$/).map((element) => Number(element.textContent!.slice(8)));
const shows = (...numbers: number[]) => waitFor(() => expect(shown()).toEqual(numbers));

/** The controls above the list, then any below it. */
const controls = () => screen.queryAllByRole("navigation", { name: "Comment navigation" });
const button = (name: string, area = controls()[0]!) => within(area).getByRole("button", { name });
const press = (name: string, area?: HTMLElement) => fireEvent.click(button(name, area));
const pageNumbers = () =>
  within(controls()[0]!)
    .queryAllByRole("button", { name: /^\d+$/ })
    .map((each) => each.textContent);
const currentPage = () =>
  within(controls()[0]!)
    .getAllByRole("button")
    .find((each) => each.ariaCurrent === "page")?.textContent;

const menu = () => screen.getByRole<HTMLSelectElement>("combobox", { name: "Sort comments" });
const sortBy = (value: string) => fireEvent.change(menu(), { target: { value } });

const count = (requests: readonly string[]) =>
  requests.filter((operation) => operation === "getRoots").length;

/** Holds every page read after the first. */
function holdLaterReads() {
  const later = held();
  return {
    release: later.release,
    onRequest: (operation: string, requests: readonly string[]) =>
      operation === "getRoots" && count(requests) > 1 ? later.promise : undefined,
  };
}

afterEach(() => vi.restoreAllMocks());

describe("pages", () => {
  it("one page has no page controls, and an empty discussion has no menu either", async () => {
    const { comment, form } = await openDiscussion({ comments: comments(1), viewer: moderator });
    expect(within(controls()[0]!).queryAllByRole("button")).toEqual([]);
    expect(menu()).toBeVisible();

    comment("Comment 1").press("Delete");
    await form("delete").submit();
    expect(await screen.findByText("No comments yet.")).toBeVisible();
    expect(controls()).toEqual([]);
  });

  it("are numbered when the backend sends a total", async () => {
    await openDiscussion({ comments: comments(5), config: perPage(2) });
    expect(pageNumbers()).toEqual(["1", "2", "3"]);
    expect(currentPage()).toBe("1");

    press("3");
    await shows(5);
    expect(currentPage()).toBe("3");
  });

  it("say only which page this is without a total", async () => {
    await openDiscussion({ comments: comments(5), config: perPage(2), withTotal: false });
    press("Next page");
    await shows(3, 4);
    expect(pageNumbers()).toEqual([]);
    expect(controls()[0]).toHaveTextContent("Page 2");
  });

  it("the numbers go when the backend stops sending a total", async () => {
    const { adapter, comment, form } = await openDiscussion({
      comments: comments(4),
      viewer: moderator,
      config: perPage(1),
    });
    press("2");
    await shows(2);
    expect(pageNumbers()).toEqual(["1", "2", "3", "4"]);

    const { getRoots } = adapter;
    adapter.getRoots = async (params) => {
      const { items, hasNextPage } = await getRoots(params);
      return { items, hasNextPage };
    };
    comment("Comment 2").press("Delete");
    await form("delete").submit();
    await shows(3);
    expect(pageNumbers()).toEqual([]);
    expect(controls()[0]).toHaveTextContent("Page 2");
  });

  it("the arrows stop at either end, and keep focus", async () => {
    const { requests } = await openDiscussion({ comments: comments(2), config: perPage(1) });
    button("Previous page").focus();
    press("Previous page");
    expect(button("Previous page")).toHaveFocus();
    expect(currentPage()).toBe("1");

    button("Next page").focus();
    press("Next page");
    await shows(2);
    press("Next page");
    expect(button("Next page")).toHaveFocus();
    expect(currentPage()).toBe("2");
    expect(count(requests)).toBe(2);
  });

  it.each([true, false])(
    "pressing Next quickly stops at the last page, with a total: %s",
    async (withTotal) => {
      const { onRequest, release } = holdLaterReads();
      const { requests } = await openDiscussion({
        comments: comments(2),
        config: perPage(1),
        withTotal,
        onRequest,
      });
      press("Next page");
      press("Next page");
      await release();

      await shows(2);
      expect(count(requests)).toBe(2);
    },
  );

  it("pressing Next quickly still skips pages that the total says are there", async () => {
    await openDiscussion({ comments: comments(3), config: perPage(1) });
    press("Next page");
    press("Next page");
    await shows(3);
  });

  it("a page left empty says so without a total, and the reader can go back", async () => {
    const second = held();
    const { comment, form } = await openDiscussion({
      comments: comments(2),
      viewer: moderator,
      config: perPage(1),
      withTotal: false,
      onRequest: (operation, requests) =>
        operation === "getRoots" && requests.includes("delete") && count(requests) > 3
          ? second.promise
          : undefined,
    });
    press("Next page");
    await shows(2);
    comment("Comment 2").press("Delete");
    await form("delete").submit();
    expect(await screen.findByText("No comments on this page.")).toBeVisible();

    // Page one is still loading in the new order, so nothing says yet that it is empty.
    sortBy("oldest");
    expect(screen.queryByText("No comments yet.")).toBeNull();
    await second.release();
    await shows(1);
  });

  it("the controls repeat under a list taller than the window, and scroll to its top", async () => {
    // jsdom does no layout. Each comment is made 500 pixels tall, in a window of 768.
    const height = (list: Element) => ({ height: list.children.length * 500 }) as DOMRect;
    vi.spyOn(HTMLUListElement.prototype, "getBoundingClientRect").mockImplementation(function (
      this: HTMLUListElement,
    ) {
      return height(this);
    });
    const scrolled: Element[] = [];
    Element.prototype.scrollIntoView = function () {
      scrolled.push(this);
    };
    await openDiscussion({ comments: comments(3), config: perPage(2) });
    expect(controls()).toHaveLength(2);

    const lowerNext = button("Next page", controls()[1]);
    lowerNext.focus();
    fireEvent.click(lowerNext);
    await shows(3);
    expect(lowerNext).toHaveFocus();
    expect(scrolled).toEqual([screen.getByText("Comment 3").closest("ul")]);
    // The page is short, but the controls just used stay.
    expect(controls()).toHaveLength(2);

    press("Previous page");
    await shows(1, 2);
    press("Next page");
    await shows(3);
    expect(controls()).toHaveLength(1);
    expect(scrolled).toHaveLength(1);
    delete (Element.prototype as Partial<Element>).scrollIntoView;
  });

  it("a page read a moment ago shows at once, without a request", async () => {
    const { requests } = await openDiscussion({ comments: comments(2), config: perPage(1) });
    press("2");
    await shows(2);
    press("1");
    expect(shown()).toEqual([1]);
    expect(count(requests)).toBe(2);
  });

  it("changing page keeps the comment form's text, and drops an open reply", async () => {
    const { comment, form, isOpen } = await openDiscussion({
      comments: comments(2),
      viewer: moderator,
      config: perPage(1),
    });
    form("comment").write("Half written");
    comment("Comment 1").press("Reply");
    press("2");
    await shows(2);
    press("1");
    await shows(1);

    expect(form("comment").text()).toBe("Half written");
    expect(isOpen("reply")).toBe(false);
  });
});

describe("sorting", () => {
  const options = {
    most: { value: "most-replies", label: "Most replies" },
    newest: { value: "newest", label: "Newest" },
    oldest: { value: "oldest", label: "Oldest" },
  };

  it("starts at newest, wherever that is in the list", async () => {
    await openDiscussion({
      comments: comments(2),
      config: { sortOptions: [options.oldest, options.newest] },
    });
    expect(menu()).toHaveValue("newest");
    expect(shown()).toEqual([1, 2]);
  });

  it("has no menu when there is one order", async () => {
    await openDiscussion({ comments: comments(2), config: { sortOptions: [options.newest] } });
    // One page as well, so there are no controls at all.
    expect(controls()).toEqual([]);
  });

  it("picking an order asks the backend for it, from page one", async () => {
    const { adapter } = await openDiscussion({ comments: comments(3), config: perPage(1) });
    const getRoots = vi.spyOn(adapter, "getRoots");
    press("3");
    await shows(3);
    sortBy("oldest");
    await waitFor(() => expect(currentPage()).toBe("1"));

    expect(getRoots).toHaveBeenLastCalledWith(
      expect.objectContaining({ sortBy: "oldest", page: 1 }),
    );
    await shows(3);
  });

  it("returns to newest, on the same page, when the host withdraws the order", async () => {
    const { change } = await openDiscussion({
      comments: comments(3),
      config: { ...perPage(1), sortOptions: [options.newest, options.oldest] },
    });
    sortBy("oldest");
    await shows(3);
    press("3");
    await shows(1);

    await change({ config: { ...perPage(1), sortOptions: [options.newest, options.most] } });
    await shows(3);
    expect(menu()).toHaveValue("newest");
    expect(currentPage()).toBe("3");
  });
});

describe("while a page or order loads", () => {
  const announced = "Updating comments";

  it("the old comments stay, marked busy, and the wait is announced", async () => {
    const { onRequest, release } = holdLaterReads();
    const { announcement } = await openDiscussion({
      comments: comments(2),
      config: perPage(1),
      onRequest,
    });
    press("2");
    expect(shown()).toEqual([1]);
    const list = screen.getByText("Comment 1").closest("ul");
    expect(list).toHaveAttribute("aria-busy", "true");
    expect(announcement()).toBe(announced);

    await release();
    await shows(2);
    expect(screen.getByText("Comment 2").closest("ul")).not.toHaveAttribute("aria-busy");
    expect(announcement()).toBe("");
  });

  it.each(["page", "order"])("only the control for the %s shows as busy", async (picked) => {
    const { onRequest, release } = holdLaterReads();
    await openDiscussion({ comments: comments(2), config: perPage(1), onRequest });
    /** The parts that the stylesheet marks as busy. */
    const busy = () => [...controls()[0]!.querySelectorAll("[data-busy]")];
    expect(busy()).toEqual([]);

    // Picking an order also returns to page one, which the reader did not pick.
    if (picked === "page") press("2");
    else sortBy("oldest");
    // On a narrow screen the page is written out instead, so it carries the mark as well.
    const page = [button("2"), screen.getAllByText("2").at(-1)!.closest("[aria-current]")];
    expect(busy()).toEqual(picked === "page" ? page : [menu().parentElement!.firstElementChild]);

    await release();
    await waitFor(() => expect(busy()).toEqual([]));
  });

  it("a refresh of the page on screen is not a wait", async () => {
    const { onRequest, release } = holdLaterReads();
    const { announcement, comment, form, requests } = await openDiscussion({
      comments: comments(2),
      viewer: moderator,
      onRequest,
    });
    comment("Comment 1").press("Delete");
    await form("delete").submit();
    await waitFor(() => expect(count(requests)).toBe(2));
    expect(screen.getByText("Comment 2").closest("ul")).not.toHaveAttribute("aria-busy");
    expect(announcement()).toBe("");

    await release();
    await shows(2);
  });

  it.each([
    ["stay", 2],
    ["stay away", 1],
  ])("the page controls %s until the new order arrives", async (_what, pages) => {
    const { onRequest, release } = holdLaterReads();
    // Page two is read before the hold, so that the change starts from the last page.
    let holding = false;
    await openDiscussion({
      comments: comments(pages),
      config: perPage(1),
      withTotal: false,
      onRequest: (operation, requests) => (holding ? onRequest(operation, requests) : undefined),
    });
    if (pages === 2) {
      press("Next page");
      await shows(2);
    }
    holding = true;
    sortBy("oldest");
    const arrows = () => within(controls()[0]!).queryAllByRole("button").length;
    expect(arrows()).toBe(pages === 2 ? 2 : 0);

    await release();
    await waitFor(() => expect(screen.queryByText(announced)).toBeNull());
    expect(arrows()).toBe(pages === 2 ? 2 : 0);
  });

  it.each([true, false])(
    "after a failure the reader can go to another page, with a total: %s",
    async (withTotal) => {
      vi.spyOn(console, "error").mockImplementation(() => {});
      const { requests } = await openDiscussion({
        comments: comments(3),
        config: perPage(1),
        withTotal,
        onRequest: (operation, sent) => {
          if (operation === "getRoots" && count(sent) > 1) throw new Error("down");
        },
      });
      button("Next page").focus();
      press("Next page");
      expect(await screen.findByRole("button", { name: "Try again" })).toBeVisible();
      expect(count(requests)).toBe(2);
      expect(shown()).toEqual([]);
      expect(button("Next page")).toHaveFocus();
      expect(menu()).toBeVisible();
      expect(controls()[0]).toHaveTextContent(withTotal ? "2 of 3" : "Page 2");

      press("Previous page");
      await shows(1);
      expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
    },
  );

  it("after a failure Try again shows the page that failed", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    await openDiscussion({
      comments: comments(3),
      config: perPage(1),
      onRequest: (operation, sent) => {
        if (operation === "getRoots" && count(sent) === 2) throw new Error("down");
      },
    });
    press("Next page");
    fireEvent.click(await screen.findByRole("button", { name: "Try again" }));
    await shows(2);
    expect(currentPage()).toBe("2");
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
  });

  it("after a failure the reader can pick another order", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    await openDiscussion({
      comments: comments(2),
      onRequest: (operation, sent) => {
        if (operation === "getRoots" && count(sent) > 1) throw new Error("down");
      },
    });
    sortBy("oldest");
    expect(await screen.findByRole("button", { name: "Try again" })).toBeVisible();
    expect(shown()).toEqual([]);

    sortBy("newest");
    await shows(1, 2);
  });
});
