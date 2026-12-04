import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ThreadSpool } from "@/index";
import { lifecycleAdapter } from "./helpers/lifecycle";
import { commentNode, rootComment } from "./fixtures/comments";

const navigations = () => screen.getAllByRole("navigation", { name: "Comment navigation" });

function draw() {
  render(
    <ThreadSpool
      adapter={lifecycleAdapter({
        getRootComments: vi.fn().mockResolvedValue({
          items: [commentNode(rootComment)],
          page: 1,
          hasNextPage: false,
        }),
      })}
      discussionId="short"
    />,
  );
}

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => vi.restoreAllMocks());

it("draws no second navigation under a list that fits the window", async () => {
  vi.spyOn(HTMLUListElement.prototype, "getBoundingClientRect").mockReturnValue({
    height: window.innerHeight - 1,
  } as DOMRect);
  draw();
  await screen.findAllByRole("article");
  expect(navigations()).toHaveLength(1);
});

it("repeats the navigation under a list taller than the window, whatever its comment count", async () => {
  vi.spyOn(HTMLUListElement.prototype, "getBoundingClientRect").mockReturnValue({
    height: window.innerHeight + 1,
  } as DOMRect);
  draw();
  await screen.findAllByRole("article");
  expect(navigations()).toHaveLength(2);
});
