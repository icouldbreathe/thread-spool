import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ThreadSpoolAdapter, ThreadSpoolConfig } from "@/core/types";
import { CachedDiscussion } from "./helpers/cache";
import { lifecycleAdapter } from "./helpers/lifecycle";
import { commentNode, rootComment } from "./fixtures/comments";

vi.setConfig({ testTimeout: 15000 });

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  // jsdom lays nothing out, so the pager's scroll has nothing to do.
  Element.prototype.scrollIntoView = vi.fn();
});

function draw(adapter: ThreadSpoolAdapter, config: ThreadSpoolConfig = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <CachedDiscussion
      adapter={adapter}
      discussionId="focus"
      config={config}
      queryClient={client}
    />,
  );
}

/** Two pages of roots: a full first page and a short last one. */
function twoPages() {
  const root = (n: number) =>
    commentNode({
      directReplyCount: 0,
      comment: {
        ...rootComment.comment,
        id: `root-${n}`,
        body: { source: { value: `Root ${n}`, mimeType: "text/plain" } },
      },
    });
  return lifecycleAdapter({
    getRootComments: vi.fn(async ({ page }: { page: number }) => ({
      items: (page === 1 ? [1, 2, 3, 4, 5, 6] : [7]).map(root),
      page,
      totalRootCount: 7,
      hasNextPage: page === 1,
    })),
  });
}

describe("focus on the pager", () => {
  it("stays on an arrow that reaches an end, under a short list too", async () => {
    const adapter = twoPages();
    draw(adapter, { commentsPerPage: 6 });
    await screen.findByText("Root 1");
    const [top, below] = screen.getAllByRole("navigation", { name: "Comment navigation" });
    const next = within(below!).getByRole("button", { name: "Next page" });
    next.focus();
    fireEvent.click(next);
    await screen.findByText("Root 7");
    await waitFor(() => expect(next).toHaveAttribute("aria-disabled", "true"));
    expect(next).not.toHaveAttribute("disabled");
    expect(next).toHaveFocus();
    fireEvent.click(next);
    expect(adapter.getRootComments).toHaveBeenCalledTimes(2);

    // Picked from above, the short page draws no second navigation.
    fireEvent.click(within(top!).getByRole("button", { name: "Previous page" }));
    await screen.findByText("Root 1");
    await waitFor(() =>
      expect(screen.getAllByRole("navigation", { name: "Comment navigation" })).toHaveLength(2),
    );
    fireEvent.click(within(top!).getByRole("button", { name: "Next page" }));
    await screen.findByText("Root 7");
    await waitFor(() =>
      expect(screen.getAllByRole("navigation", { name: "Comment navigation" })).toHaveLength(1),
    );
  });
});
