import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CommentNode, ThreadSpoolAdapter, ThreadSpoolConfig } from "@/core/types";
import {
  CommentFormLayout,
  type CommentFormLayoutProps,
} from "@/react/ui/forms/layout/CommentFormLayout";
import { CachedDiscussion } from "./helpers/cache";
import { deferred, lifecycleAdapter } from "./helpers/lifecycle";
import { commentNode, replyOne, rootComment, rootResult } from "./fixtures/comments";

vi.setConfig({ testTimeout: 15000 });

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  // jsdom lays nothing out, so the pager's scroll has nothing to do.
  Element.prototype.scrollIntoView = vi.fn();
  // ...and has no height: a list of more than five roots stands for one taller than the window.
  vi.spyOn(HTMLUListElement.prototype, "getBoundingClientRect").mockImplementation(function (
    this: HTMLUListElement,
  ) {
    const height = this.querySelectorAll(":scope > li").length > 5 ? 5000 : 100;
    return { height } as DOMRect;
  });
});

const formProps = {
  label: "Test form",
  bodyLabel: "Body",
  body: "Hello",
  onBodyChange: vi.fn(),
  maxCommentLength: 100,
  loading: false,
  errorMsg: null,
  onSubmit: vi.fn(),
  actions: <button type="submit">Commit</button>,
} satisfies CommentFormLayoutProps;

describe("focus after a submit", () => {
  /**
   * A browser drops focus from a control as it is disabled. jsdom does not, so
   * the writing line gives it up just before the submit starts.
   */
  function send(view: ReturnType<typeof render>) {
    const body = screen.getByRole("textbox", { name: "Body" });
    body.focus();
    body.blur();
    view.rerender(<CommentFormLayout {...formProps} loading />);
    expect(document.body).toHaveFocus();
  }

  it("returns to the writing line when the submit fails", () => {
    const view = render(<CommentFormLayout {...formProps} />);
    send(view);
    view.rerender(<CommentFormLayout {...formProps} errorMsg="Not posted" />);
    expect(screen.getByRole("textbox", { name: "Body" })).toHaveFocus();
  });

  it("places none when the submit succeeds", () => {
    const view = render(<CommentFormLayout {...formProps} />);
    send(view);
    view.rerender(<CommentFormLayout {...formProps} body="" />);
    expect(document.body).toHaveFocus();
  });

  it("stays where the reader has since moved it", () => {
    const tree = (state: Partial<CommentFormLayoutProps>) => (
      <>
        <CommentFormLayout {...formProps} {...state} />
        <button type="button">Elsewhere</button>
      </>
    );
    const view = render(tree({}));
    view.rerender(tree({ loading: true }));
    screen.getByRole("button", { name: "Elsewhere" }).focus();
    view.rerender(tree({ errorMsg: "Not posted" }));
    expect(screen.getByRole("button", { name: "Elsewhere" })).toHaveFocus();
  });

  it("is left alone by a message that follows no submit", () => {
    const view = render(<CommentFormLayout {...formProps} />);
    view.rerender(<CommentFormLayout {...formProps} errorMsg="Name cannot be empty" />);
    expect(document.body).toHaveFocus();
  });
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

describe("signed out where guests cannot post", () => {
  it.each([false, true])("asks for a name only if guests can post: %s", async (allowAnonymous) => {
    draw(lifecycleAdapter({}, 0), { allowAnonymous });
    const form = await screen.findByRole("form", { name: "Comment form" });
    const name = within(form).getByRole("textbox", { name: "Name" });
    expect(name).toHaveProperty("disabled", !allowAnonymous);
    const text = within(form).getByRole("textbox", { name: "Comment text" });
    expect(text).toHaveProperty("disabled", !allowAnonymous);
    expect(text).toHaveAttribute(
      "placeholder",
      allowAnonymous ? "Write a comment…" : "Sign in to post",
    );
  });
});

function reply(n: number): CommentNode {
  return commentNode({
    ...replyOne,
    comment: {
      ...replyOne.comment,
      id: `reply-${n}`,
      author: { type: "guest", displayName: `Replier ${n}` },
      body: { source: { value: `Reply ${n}`, mimeType: "text/plain" } },
    },
  });
}

/** One root with a previewed reply and two more to show, one at a time. */
function pagedReplies(getReplies: ThreadSpoolAdapter["getReplies"]) {
  return lifecycleAdapter({
    getRootComments: async () =>
      rootResult([{ ...rootComment, directReplyCount: 3 }], 1, 1, {
        items: [reply(1)],
        continuation: "1",
      }),
    getReplies,
  });
}

const slice = () => ({ items: [reply(1), reply(2), reply(3)], continuation: null });

describe("focus while replies load", () => {
  const config = { replyFetchSize: 3, replyRevealIncrement: 1, replyPreviewSize: 1 };

  it("stays on the button, then moves to the first reply of the last load", async () => {
    const gate = deferred<void>();
    const getReplies = vi.fn<ThreadSpoolAdapter["getReplies"]>(async () => {
      await gate.promise;
      return slice();
    });
    draw(pagedReplies(getReplies), config);
    const more = await screen.findByRole("button", { name: "Load more replies" });
    more.focus();
    fireEvent.click(more);
    await waitFor(() => expect(more).toHaveAttribute("aria-disabled", "true"));
    expect(more).not.toHaveAttribute("disabled");
    fireEvent.click(more);
    await act(async () => gate.resolve());
    await screen.findByText("Reply 2");
    await waitFor(() => expect(more).not.toHaveAttribute("aria-disabled"));
    expect(more).toHaveFocus();

    fireEvent.click(more);
    const card = (await screen.findByText("Reply 3")).closest<HTMLElement>('[role="article"]')!;
    await waitFor(() => expect(card).toHaveFocus());
    expect(more).not.toBeInTheDocument();
    // Focusable only while it holds the focus handed to it.
    act(() => card.blur());
    expect(card).not.toHaveAttribute("tabindex");
  });

  it("follows a failed load to Try again, and its success back", async () => {
    const getReplies = vi
      .fn<ThreadSpoolAdapter["getReplies"]>(async () => slice())
      .mockRejectedValueOnce(new Error("Offline"))
      .mockRejectedValueOnce(new Error("Still offline"));
    draw(pagedReplies(getReplies), config);
    const more = await screen.findByRole("button", { name: "Load more replies" });
    more.focus();
    fireEvent.click(more);
    const retry = await screen.findByRole("button", { name: "Try again" });
    await waitFor(() => expect(retry).toHaveFocus());

    // A first read tried again draws the loading button, then a new Try again.
    fireEvent.click(retry);
    await waitFor(() => expect(getReplies).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.getByRole("button", { name: "Try again" })).toHaveFocus());

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await screen.findByText("Reply 2");
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Load more replies" })).toHaveFocus(),
    );
  });

  it("takes no focus for a load asked for without it", async () => {
    const getReplies = vi.fn<ThreadSpoolAdapter["getReplies"]>(async () => slice());
    draw(pagedReplies(getReplies), config);
    const more = await screen.findByRole("button", { name: "Load more replies" });
    fireEvent.click(more);
    await screen.findByText("Reply 2");
    fireEvent.click(await screen.findByRole("button", { name: "Load more replies" }));
    await screen.findByText("Reply 3");
    expect(document.body).toHaveFocus();
  });
});

describe("focus on the feed's Try again", () => {
  /** A first read that fails, fails again once released, and then answers. */
  function failingTwice() {
    const second = deferred<void>();
    const getRootComments = vi
      .fn<ThreadSpoolAdapter["getRootComments"]>(async () => rootResult([rootComment], 1))
      .mockRejectedValueOnce(new Error("Offline"))
      .mockImplementationOnce(async () => {
        await second.promise;
        throw new Error("Still offline");
      });
    return { adapter: lifecycleAdapter({ getRootComments }), second };
  }

  async function pressRetry() {
    const retry = await screen.findByRole("button", { name: "Try again" });
    retry.focus();
    fireEvent.click(retry);
    return retry;
  }

  it("takes the new button when a first read fails again, and none on success", async () => {
    const { adapter, second } = failingTwice();
    draw(adapter);
    const retry = await pressRetry();
    // The skeleton stands in, so the button is gone while the read runs.
    await screen.findByText("Loading comments");
    expect(retry).not.toBeInTheDocument();

    await act(async () => second.resolve());
    const again = await screen.findByRole("button", { name: "Try again" });
    await waitFor(() => expect(again).toHaveFocus());

    fireEvent.click(again);
    await screen.findByRole("article");
    expect(document.body).toHaveFocus();
  });

  it("stays where the reader has since moved it", async () => {
    const { adapter, second } = failingTwice();
    // Guests may post, so the writing line can take focus.
    draw(adapter, { allowAnonymous: true });
    await pressRetry();
    await screen.findByText("Loading comments");
    const body = screen.getByRole("textbox", { name: "Comment text" });
    act(() => body.focus());

    await act(async () => second.resolve());
    await screen.findByRole("button", { name: "Try again" });
    expect(body).toHaveFocus();
  });

  it("takes the new button when a picked page fails again, the old one standing in", async () => {
    const second = deferred<void>();
    let laterReads = 0;
    const getRootComments = vi.fn<ThreadSpoolAdapter["getRootComments"]>(async ({ page }) => {
      if (page === 1) return { ...rootResult([rootComment], 1, 2), hasNextPage: true };
      if (++laterReads > 1) await second.promise;
      throw new Error("Offline");
    });
    draw(lifecycleAdapter({ getRootComments }), { commentsPerPage: 1 });
    fireEvent.click(await screen.findByRole("button", { name: "Next page" }));
    const retry = await pressRetry();
    // The first page shows again while the second is retried.
    await screen.findByRole("article");
    expect(retry).not.toBeInTheDocument();

    await act(async () => second.resolve());
    const again = await screen.findByRole("button", { name: "Try again" });
    await waitFor(() => expect(again).toHaveFocus());
  });
});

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
