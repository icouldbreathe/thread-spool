import { it, expect, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient } from "@tanstack/react-query";
import { ThreadSpool } from "@/index";
import { CachedDiscussion } from "./helpers/cache";
import { deferred, lifecycleAdapter } from "./helpers/lifecycle";
import { commentNode, rootComment } from "./fixtures/comments";
import { invalidateDiscussionComments } from "@/react/client/queries";

vi.setConfig({ testTimeout: 15000 });

function setup(config = {}, options = {}) {
  function node(id, parentId, text, directReplyCount = 0, replies = null) {
    return commentNode(
      {
        directReplyCount,
        comment: {
          ...rootComment.comment,
          id,
          parentId,
          body: { source: { value: text, mimeType: "text/plain" } },
        },
      },
      replies,
    );
  }
  const direct = Array.from({ length: 8 }, (_, i) =>
    node(`reply-${i + 1}`, "root-1", `Reply ${i + 1}`, i === 0 ? 1 : 0),
  );
  const orphan = node("orphan", "root-3", "Surviving reply");
  const collections = {
    "root-1": direct,
    "reply-1": [node("nested-1", "reply-1", "Nested reply 1", 1)],
    "nested-1": [node("nested-2", "nested-1", "Nested reply 2")],
    "root-3": [orphan],
  };
  const items = [
    node("root-1", null, "Root 1", direct.length, { items: direct.slice(0, 3), continuation: "3" }),
    node("root-2", null, "Root 2"),
    {
      kind: "tombstone",
      view: { tombstone: { id: "root-3", parentId: null }, directReplyCount: 1 },
      replies: { items: [orphan], continuation: null },
    },
    ...[4, 5, 6].map((n) => node(`root-${n}`, null, `Root ${n}`)),
  ];
  const adapter = lifecycleAdapter({
    getRootComments: vi.fn(async ({ sortBy, page, limit }) => {
      const ordered = sortBy === "oldest" ? [...items].reverse() : items;
      return {
        items: ordered.slice((page - 1) * limit, page * limit),
        ...(options.includeRootTotal === false ? {} : { totalRootCount: items.length }),
        hasNextPage: page * limit < items.length,
      };
    }),
    getReplies: vi.fn(async ({ parentId, continuation, limit }) => {
      const replies = collections[parentId] ?? [];
      const offset = Number(continuation ?? 0);
      const end = Math.min(offset + limit, replies.length);
      return {
        items: replies.slice(offset, end),
        continuation: end < replies.length ? String(end) : null,
      };
    }),
  });
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } },
  });
  const view = render(
    <CachedDiscussion
      adapter={adapter}
      discussionId="fixture"
      session={{ sessionKey: null, user: null }}
      config={{ allowAnonymous: true, commentsPerPage: 4, ...config }}
      queryClient={client}
    />,
  );
  return { adapter, client, ...view };
}

const roots = (container) => container.querySelectorAll('li[data-depth="0"]');

const card = (node) => within(node.querySelector(".thread-spool-comment"));
/** The current page as written out between the arrows, its number set apart. */
const writtenPages = (text) =>
  screen.queryAllByText(
    (_, node) => node.matches('[aria-current="page"]') && node.textContent === text,
  );

it("renders bounded previews with no autonomous parent reads and replaces numbered roots", async () => {
  const { container, adapter } = setup();
  await screen.findByText("Root 1", { exact: false });
  await waitFor(() => expect(roots(container)).toHaveLength(4));
  expect(container.querySelectorAll('li[data-depth="1"]').length).toBeLessThanOrEqual(12);
  expect(adapter.getReplies.mock.calls.map(([input]) => input)).toHaveLength(0);

  fireEvent.click(screen.getAllByRole("button", { name: "Next page" })[0]);
  await waitFor(() => expect(roots(container)[0]).toHaveTextContent("Root 5"));
  expect(roots(container)).toHaveLength(2);
});

it("keeps the same unfinished reply form through short-prefix handoff and refresh failure", async () => {
  const { container, adapter, client } = setup({ replyFetchSize: 2 });
  await waitFor(() => expect(roots(container)).toHaveLength(4));
  const parent = roots(container)[0];
  const previewReply = parent.querySelector('li[data-depth="1"]');
  fireEvent.click(card(previewReply).getByRole("button", { name: "Reply" }));
  const input = await screen.findByRole("textbox", { name: "Reply" });
  fireEvent.change(input, { target: { value: "keep this input" } });
  const load = within(parent).getAllByRole("button", { name: "Load more replies" }).at(-1);
  fireEvent.click(load);
  await waitFor(() => expect(load).not.toHaveAttribute("aria-disabled"));
  expect(screen.getByRole("textbox", { name: "Reply" })).toBe(input);
  fireEvent.click(load);
  await waitFor(() => expect(parent.querySelectorAll('li[data-depth="1"]')).toHaveLength(4));
  expect(screen.getByRole("textbox", { name: "Reply" })).toBe(input);

  adapter.getRootComments.mockRejectedValueOnce(new Error("Root refresh failed"));
  await act(() => invalidateDiscussionComments(client, "fixture"));
  expect(input).toHaveValue("keep this input");
  expect(input).toBeInTheDocument();
});

it.each([
  { action: "Reply", formName: "Reply form", inputName: "Reply" },
  { action: "Edit", formName: "Edit form", inputName: "Edit your comment" },
])(
  "preserves unfinished $action input through root refresh failure and recovery",
  async ({ action, formName, inputName }) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { container, adapter, client } = setup();
    await waitFor(() => expect(roots(container)).toHaveLength(4));
    const parent = roots(container)[0];
    fireEvent.click(await card(parent).findByRole("button", { name: action }));
    const form = await screen.findByRole("form", { name: formName });
    const input = within(form).getByRole("textbox", { name: inputName });
    fireEvent.change(input, { target: { value: "Unfinished inline input" } });

    const recovery = deferred();
    const readRoots = adapter.getRootComments.getMockImplementation();
    adapter.getRootComments
      .mockRejectedValueOnce(new Error("Root refresh failed"))
      .mockImplementationOnce(async (params) => {
        await recovery.promise;
        const page = await readRoots(params);
        const [first, ...rest] = page.items;
        return {
          ...page,
          items: [
            {
              ...first,
              view: {
                ...first.view,
                comment: {
                  ...first.view.comment,
                  body: { source: { value: "Refreshed root", mimeType: "text/plain" } },
                },
              },
            },
            ...rest,
          ],
        };
      });

    await act(() => invalidateDiscussionComments(client, "fixture"));
    const failure = await screen.findByText("We couldn’t load comments. Please try again.");
    expect(failure).toBeVisible();
    expect(roots(container)[0]).toBe(parent);
    expect(screen.getByRole("form", { name: formName })).toBe(form);
    expect(within(form).getByRole("textbox", { name: inputName })).toBe(input);
    expect(input).toHaveValue("Unfinished inline input");

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("button", { name: "Trying again" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    expect(screen.getByRole("form", { name: formName })).toBe(form);
    expect(input).toBeInTheDocument();
    expect(input).toHaveValue("Unfinished inline input");
    await act(async () => recovery.resolve());
    await waitFor(() => expect(screen.queryByRole("button", { name: "Trying again" })).toBeNull());

    expect(failure).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
    expect(roots(container)[0]).toBe(parent);
    expect(screen.getByRole("form", { name: formName })).toBe(form);
    expect(within(form).getByRole("textbox", { name: inputName })).toBe(input);
    expect(input).toHaveValue("Unfinished inline input");
    fireEvent.click(within(form).getByRole("button", { name: "Cancel" }));
    expect(await card(parent).findByText("Refreshed root")).toBeVisible();
  },
);

it("opens deeper collections explicitly and keeps allowed descendants under a deleted parent replyable", async () => {
  const { container, adapter } = setup();
  await waitFor(() => expect(roots(container)).toHaveLength(4));
  const parent = roots(container)[0];
  const reply = parent.querySelector('li[data-depth="1"]');

  expect(reply.querySelector('li[data-depth="2"]')).toBeNull();
  fireEvent.click(within(reply).getByRole("button", { name: "Load more replies" }));
  await screen.findByText("Nested reply 1");
  expect(adapter.getReplies.mock.calls.map(([input]) => input)).toMatchObject([
    { parentId: "reply-1" },
  ]);
  const marker = roots(container)[2];
  expect(marker).toHaveTextContent("Deleted comment");
  const markerCard = marker.querySelector(".thread-spool-comment");
  const liveCard = parent.querySelector(".thread-spool-comment");
  expect(markerCard.className).toBe(liveCard.className);
  const markerLine = markerCard.querySelector("[data-thread-line-hit]");
  expect(markerLine).not.toBeNull();
  fireEvent.click(markerLine);
  expect(within(marker).getByRole("button", { name: "View 1 reply" })).toBeInTheDocument();
  fireEvent.click(markerLine);
  expect(within(marker.querySelector(".thread-spool-comment")).queryByRole("button")).toBeNull();
  expect(
    card(marker.querySelector('li[data-depth="1"]')).getByRole("button", { name: "Reply" }),
  ).toBeEnabled();
});

it("handles absent totals and an empty later page without inventing a last-page jump", async () => {
  const options = { includeRootTotal: false };
  const { container, adapter, client } = setup({}, options);
  await waitFor(() => expect(roots(container)).toHaveLength(4));
  expect(writtenPages("Page 1")).not.toHaveLength(0);
  fireEvent.click(screen.getAllByRole("button", { name: "Next page" })[0]);
  await waitFor(() => expect(roots(container)[0]).toHaveTextContent("Root 5"));
  const get = adapter.getRootComments;
  adapter.getRootComments = async (params) => ({
    ...(await get(params)),
    items: [],
    hasNextPage: false,
  });
  await act(() => invalidateDiscussionComments(client, "fixture"));
  await waitFor(() => expect(roots(container)).toHaveLength(0));
  expect(writtenPages("Page 2")).toHaveLength(1);
  expect(screen.getByRole("button", { name: "Previous page" })).not.toHaveAttribute(
    "aria-disabled",
  );
  expect(screen.getByRole("button", { name: "Next page" })).toHaveAttribute(
    "aria-disabled",
    "true",
  );
});

it("keeps roots at depth zero without reply controls and reports structural mismatch only to developers", async () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const { container, adapter } = setup({ maxReplyDepth: 0 });
  await waitFor(() => expect(roots(container)).toHaveLength(4));
  expect(container.querySelectorAll('li[data-depth="1"]')).toHaveLength(0);
  expect(screen.queryByRole("button", { name: "Reply" })).toBeNull();
  expect(adapter.getReplies.mock.calls.map(([input]) => input)).toHaveLength(0);
  expect(warn).toHaveBeenCalled();
});

it("keeps a persisted submission pending until the discussion refresh lands", async () => {
  const { adapter, container } = setup();
  await waitFor(() => expect(roots(container)).toHaveLength(4));
  const get = adapter.getRootComments;
  let release;
  adapter.getRootComments = (params) =>
    new Promise((resolve) => {
      release = () => get(params).then(resolve);
    });
  fireEvent.change(screen.getByRole("textbox", { name: "Name" }), { target: { value: "Author" } });
  fireEvent.change(screen.getByRole("textbox", { name: "Comment text" }), {
    target: { value: "A persisted root" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Post" }));
  // Persisted, but not yet in the discussion: the composer keeps the draft and
  // its button keeps the pending write until the refresh shows the comment.
  await waitFor(() => expect(release).toBeTypeOf("function"));
  expect(screen.getByRole("button", { name: "Posting" })).toBeDisabled();
  expect(screen.getByRole("textbox", { name: "Comment text" })).toHaveValue("A persisted root");
  await act(async () => {
    await release();
  });
  await waitFor(() =>
    expect(screen.getByRole("textbox", { name: "Comment text" })).toHaveValue(""),
  );
});

it("provides a local retry after a failed expansion while preserving the preview", async () => {
  const { container, adapter } = setup({ commentsPerPage: 1 });
  await waitFor(() => expect(roots(container)).toHaveLength(1));
  const parent = roots(container)[0];
  adapter.getReplies.mockRejectedValueOnce(new Error("Reply read failed"));
  fireEvent.click(within(parent).getAllByRole("button", { name: "Load more replies" }).at(-1));
  const retry = await within(parent).findByRole("button", { name: "Try again" });
  expect(parent.querySelectorAll('li[data-depth="1"]')).toHaveLength(3);
  fireEvent.click(retry);
  await waitFor(() => expect(parent.querySelectorAll('li[data-depth="1"]')).toHaveLength(8));
});

it.each([false, true])(
  "returns to newest, page one after posting from oldest with omitted count=%s",
  async (omitRootCount) => {
    const options = { includeRootTotal: !omitRootCount };
    const { container, adapter } = setup({ commentsPerPage: 2 }, options);
    await waitFor(() => expect(roots(container)).toHaveLength(2));
    fireEvent.change(screen.getByRole("combobox", { name: "Sort comments" }), {
      target: { value: "oldest" },
    });
    await waitFor(() => expect(roots(container)[0]).toHaveTextContent("Root 6"));
    fireEvent.click(screen.getByRole("button", { name: "Next page" }));
    await waitFor(() => expect(roots(container)[0]).toHaveTextContent("Root 4"));
    const main = within(screen.getByRole("form", { name: "Comment form" }));
    fireEvent.change(main.getByRole("textbox", { name: "Name" }), { target: { value: "Guest" } });
    fireEvent.change(main.getByRole("textbox", { name: "Comment text" }), {
      target: { value: "Posted while reading oldest" },
    });
    fireEvent.submit(screen.getByRole("form", { name: "Comment form" }));
    await waitFor(() =>
      expect(main.getByRole("textbox", { name: "Comment text" })).toHaveValue(""),
    );
    // The new comment is the newest, so the reader is taken to where it is.
    expect(screen.getByRole("combobox", { name: "Sort comments" })).toHaveValue("newest");
    await waitFor(() =>
      expect(adapter.getRootComments).toHaveBeenLastCalledWith(
        expect.objectContaining({ sortBy: "newest", page: 1 }),
      ),
    );
    await waitFor(() => expect(roots(container)[0]).not.toHaveTextContent("Root 6"));
    if (omitRootCount) expect(writtenPages("Page 1")).toHaveLength(1);
    else expect(screen.getByRole("button", { name: "1" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("button", { name: "Previous page" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  },
);

it("drops an old known total and corrects a known empty page only from authoritative results", async () => {
  const { container, adapter, client } = setup({ commentsPerPage: 2 });
  await waitFor(() => expect(roots(container)).toHaveLength(2));
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  await waitFor(() => expect(roots(container)[0]).toHaveTextContent("Deleted comment"));
  const get = adapter.getRootComments.getMockImplementation();
  adapter.getRootComments.mockImplementation(async (input) => {
    const { totalRootCount, ...page } = await get(input);
    return page;
  });
  await act(() => invalidateDiscussionComments(client, "fixture"));
  await waitFor(() => expect(writtenPages("Page 2")).toHaveLength(1));
  expect(screen.queryByRole("button", { name: "3" })).toBeNull();
  adapter.getRootComments = async (params) => ({
    items: [],
    totalRootCount: 0,
    hasNextPage: false,
  });
  await act(() => invalidateDiscussionComments(client, "fixture"));
  await waitFor(() =>
    expect(screen.getByRole("button", { name: "1" })).toHaveAttribute("aria-current", "page"),
  );
  expect(await screen.findByText(/No comments yet/)).toBeInTheDocument();
});

it("retains independent descendants on root refresh and caps indentation while allowing deeper replies", async () => {
  const { container, client } = setup({ commentsPerPage: 1, maxIndentationDepth: 1 });
  await waitFor(() => expect(roots(container)).toHaveLength(1));
  const root = roots(container)[0];
  let parent = root.querySelector('li[data-depth="1"]');
  for (let n = 1; n <= 2; n++) {
    fireEvent.click(within(parent).getByRole("button", { name: "Load more replies" }));
    await screen.findByText(`Nested reply ${n}`);
    parent = root.querySelector(`li[data-depth="${n + 1}"]`);
  }
  expect(card(parent).getByRole("button", { name: "Reply" })).toBeEnabled();
  // Past the indentation cap the list stops indenting and stops drawing; the
  // cap is now carried by the data contract instead of an inline margin.
  expect(parent.parentElement.parentElement.parentElement).not.toHaveAttribute("data-thread-lines");
  await act(() => invalidateDiscussionComments(client, "fixture"));
  expect(screen.getByText("Nested reply 2")).toBeInTheDocument();
});

it("reflects confirmed branch removal even while preserving other loaded cards", async () => {
  const { container, client, adapter } = setup({ commentsPerPage: 2 });
  await waitFor(() => expect(roots(container)).toHaveLength(2));
  const survivor = roots(container)[1];
  const get = adapter.getRootComments;
  adapter.getRootComments = async (params) => {
    const result = await get(params);
    return {
      ...result,
      items: result.items.filter(
        (node) => node.kind !== "comment" || node.view.comment.id !== "root-1",
      ),
      totalRootCount: 5,
    };
  };
  await act(() => invalidateDiscussionComments(client, "fixture"));
  await waitFor(() => expect(roots(container)).toHaveLength(1));
  expect(roots(container)[0]).toBe(survivor);
  expect(screen.queryByText("Root 1", { exact: false })).toBeNull();
});
