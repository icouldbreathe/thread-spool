import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { bob, openDiscussion, type ThreadSpec } from "./helpers/openDiscussion";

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
const menu = () => screen.getByRole<HTMLSelectElement>("combobox", { name: "Sort comments" });
const sortBy = (value: string) => fireEvent.change(menu(), { target: { value } });

/** A request that waits until the test lets it go. */
function held() {
  let release!: () => void;
  const promise = new Promise<void>((resolve) => (release = resolve));
  return { promise, release: () => act(async () => release()) };
}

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
});

describe("while a page or order loads", () => {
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
