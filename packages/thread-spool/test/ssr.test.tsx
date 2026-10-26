// @vitest-environment node
//
// SSR gate: every render in this file runs under a node-environment
// `renderToString`, where `window`, `document`, and `localStorage` are
// undefined by construction. Any module-evaluation or render-time access to
// a browser global throws and fails the suite.
//
// The seeded full-render (content SSR) case warms the cache via
// `prefetchThreadSpoolQueries`; the subtree tests below seed the cache
// directly with the package's query keys.
import { describe, expect, it, vi } from "vitest";
import { renderToString } from "react-dom/server";
import { QueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import {
  ThreadSpool,
  ThreadSpoolProvider,
  createLegacyThreadSpoolAdapter,
  prefetchThreadSpoolQueries,
} from "@/index";
import type {
  CommentPage,
  ThreadSpoolAdapter,
  ViewerCommentPolicy,
} from "@/core/types";
import CommentForm from "@/react/ui/forms/CommentForm";
import CommentList from "@/react/ui/comments/CommentList";
import CommentCard from "@/react/ui/comments/card/CommentCard";
import Replies from "@/react/ui/comments/thread/CommentReplies";
import InfoButton from "@/react/ui/primitives/InfoButton";
import {
  CommentActionProvider,
  type CommentActionContextProps,
} from "@/react/client/context/CommentActionContext";
import { ReplyBatcherProvider } from "@/react/client/context/ReplyBatcherContext";
import {
  rootComment,
  replyOne,
  replyTwo,
} from "./fixtures/comments";

const DISCUSSION_ID = "ssr-discussion";
const SESSION_KEY = "ssr-session";
const ROOT_PARENT_ID = rootComment.comment.id;

// Key shapes mirror the package's hooks:
// - usePaginatedComments: ["comments", discussionId, sortBy, page, limit]
// - useViewerCommentPolicy: ["viewerPolicy", sessionKey]
// - useInfiniteReplies: ["replies", discussionId, parentId]
const ROOT_PAGE: CommentPage = {
  comments: [rootComment],
  page: 1,
  totalPages: 1,
};

const ANONYMOUS_POLICY: ViewerCommentPolicy = {
  identity: null,
  canModerate: false,
  editWindowSeconds: 300,
};

function seedThreadSpoolCache(queryClient: QueryClient): void {
  queryClient.setQueryData(
    ["comments", DISCUSSION_ID, "newest", 1, 10],
    ROOT_PAGE
  );
  queryClient.setQueryData(["viewerPolicy", SESSION_KEY], ANONYMOUS_POLICY);
  queryClient.setQueryData(
    ["replies", DISCUSSION_ID, ROOT_PARENT_ID],
    {
      pages: [
        {
          comments: [replyOne, replyTwo],
          page: 1,
          totalPages: 1,
        },
      ],
      pageParams: [1],
    }
  );
}

/**
 * Every adapter method throws when called. SSR rendering must never fetch;
 * any render-time data access fails the suite with the method name.
 */
function createUnreachableAdapter(): ThreadSpoolAdapter {
  const unreachable = (method: string) => () => {
    throw new Error(
      `ThreadSpoolAdapter.${method} was called during SSR render; ` +
        "server rendering must not fetch"
    );
  };

  return {
    getViewerCommentPolicy: vi.fn(unreachable("getViewerCommentPolicy")),
    list: vi.fn(unreachable("list")),
    listFirstRepliesBatch: vi.fn(unreachable("listFirstRepliesBatch")),
    create: vi.fn(unreachable("create")),
    update: vi.fn(unreachable("update")),
    delete: vi.fn(unreachable("delete")),
  };
}

function createCommentActionValue(): CommentActionContextProps {
  return {
    discussionId: DISCUSSION_ID,
    onNewComment: () => {},
    activeAction: null,
    setActiveAction: () => {},
    highlightedCommentId: null,
  };
}

function renderSubtree(ui: ReactNode, queryClient?: QueryClient): string {
  return renderToString(
    <ThreadSpoolProvider
      adapter={createUnreachableAdapter()}
      sessionKey={SESSION_KEY}
      queryClient={queryClient ?? new QueryClient()}
    >
      <ReplyBatcherProvider discussionId={DISCUSSION_ID}>
        <CommentActionProvider value={createCommentActionValue()}>
          {ui}
        </CommentActionProvider>
      </ReplyBatcherProvider>
    </ThreadSpoolProvider>
  );
}

describe("SSR (node environment)", () => {
  it("imports the package entry under node without browser globals", () => {
    // The import at the top of this file is the module-evaluation check;
    // assert the public API is intact.
    expect(typeof ThreadSpool).toBe("function");
    expect(typeof ThreadSpoolProvider).toBe("function");
    expect(typeof createLegacyThreadSpoolAdapter).toBe("function");
  });

  describe("<ThreadSpool> full render", () => {
    it("renders the loading skeleton with an unseeded cache and does not fetch", () => {
      const adapter = createUnreachableAdapter();

      const html = renderToString(
        <ThreadSpool
          adapter={adapter}
          sessionKey={SESSION_KEY}
          discussionId={DISCUSSION_ID}
          queryClient={new QueryClient()}
        />
      );

      expect(html).toContain("Comments");
      expect(html).toContain("Loading comments..");
      expect(html).not.toContain("Root Author");

      expect(adapter.getViewerCommentPolicy).not.toHaveBeenCalled();
      expect(adapter.list).not.toHaveBeenCalled();
      expect(adapter.listFirstRepliesBatch).not.toHaveBeenCalled();
      expect(adapter.create).not.toHaveBeenCalled();
      expect(adapter.update).not.toHaveBeenCalled();
      expect(adapter.delete).not.toHaveBeenCalled();
    });

    it("renders real content from a cache warmed by prefetchThreadSpoolQueries", async () => {
      const adapter = {
        getViewerCommentPolicy: vi.fn().mockResolvedValue(ANONYMOUS_POLICY),
        list: vi.fn().mockResolvedValue(ROOT_PAGE),
        listFirstRepliesBatch: vi.fn().mockResolvedValue({
          [ROOT_PARENT_ID]: {
            comments: [replyOne, replyTwo],
            page: 1,
            totalPages: 1,
          },
        }),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      };
      const queryClient = new QueryClient();

      await prefetchThreadSpoolQueries(queryClient, {
        adapter,
        discussionId: DISCUSSION_ID,
        sessionKey: SESSION_KEY,
      });

      // The helper uses the package's private key/option shapes: root
      // page one with the default sort and limit, and a first-replies
      // batch for exactly the parents with direct replies.
      expect(adapter.list).toHaveBeenCalledWith(
        expect.objectContaining({
          discussionId: DISCUSSION_ID,
          sortBy: "newest",
          page: 1,
          limit: 10,
        })
      );
      expect(adapter.listFirstRepliesBatch).toHaveBeenCalledWith(
        expect.objectContaining({
          discussionId: DISCUSSION_ID,
          parentIds: [ROOT_PARENT_ID],
          limit: 3,
        })
      );

      expect(adapter.list).toHaveBeenCalledTimes(1);
      expect(adapter.getViewerCommentPolicy).toHaveBeenCalledTimes(1);
      expect(adapter.listFirstRepliesBatch).toHaveBeenCalledTimes(1);

      const html = renderToString(
        <ThreadSpool
          adapter={adapter}
          sessionKey={SESSION_KEY}
          discussionId={DISCUSSION_ID}
          queryClient={queryClient}
        />
      );

      expect(html).toContain("Root Author");
      expect(html).toContain("<p>Root comment</p>");
      expect(html).toContain("First reply");
      expect(html).toContain("Second reply");
      expect(html).not.toContain("Loading comments..");

      // The warmed cache satisfies every query the render runs, so the
      // server render performs no fetches of its own.
      expect(adapter.list).toHaveBeenCalledTimes(1);
      expect(adapter.getViewerCommentPolicy).toHaveBeenCalledTimes(1);
      expect(adapter.listFirstRepliesBatch).toHaveBeenCalledTimes(1);
    });

    it("seeds matching keys when a custom config is shared with the component", async () => {
      const adapter = {
        getViewerCommentPolicy: vi.fn().mockResolvedValue(ANONYMOUS_POLICY),
        list: vi.fn().mockResolvedValue(ROOT_PAGE),
        listFirstRepliesBatch: vi.fn().mockResolvedValue({
          [ROOT_PARENT_ID]: {
            comments: [replyOne, replyTwo],
            page: 1,
            totalPages: 1,
          },
        }),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      };
      const queryClient = new QueryClient();
      const props = {
        adapter,
        discussionId: DISCUSSION_ID,
        sessionKey: SESSION_KEY,
        config: {
          allowAnonymous: true,
          commentsPerPage: 7,
          repliesPerPage: 2,
        },
      };

      await prefetchThreadSpoolQueries(queryClient, props);

      // The helper resolves config like ThreadSpoolProvider does.
      expect(adapter.list).toHaveBeenCalledWith(
        expect.objectContaining({ limit: 7 })
      );
      expect(adapter.listFirstRepliesBatch).toHaveBeenCalledWith(
        expect.objectContaining({ limit: 2 })
      );

      expect(adapter.list).toHaveBeenCalledTimes(1);
      expect(adapter.getViewerCommentPolicy).toHaveBeenCalledTimes(1);
      expect(adapter.listFirstRepliesBatch).toHaveBeenCalledTimes(1);

      // Spreading the same props object into the component keeps the cache
      // keys in sync: content renders from the warmed cache.
      const html = renderToString(
        <ThreadSpool {...props} queryClient={queryClient} />
      );

      expect(html).toContain("Root Author");
      expect(html).toContain("<p>Root comment</p>");
      expect(html).toContain("First reply");
      expect(html).not.toContain("Loading comments..");

      expect(adapter.list).toHaveBeenCalledTimes(1);
      expect(adapter.getViewerCommentPolicy).toHaveBeenCalledTimes(1);
      expect(adapter.listFirstRepliesBatch).toHaveBeenCalledTimes(1);
    });

    it("does not batch replies when the prefetched roots have none", async () => {
      const adapter = {
        ...createUnreachableAdapter(),
        list: vi.fn().mockResolvedValue({ ...ROOT_PAGE, comments: [{ ...rootComment, directReplyCount: 0 }] }),
        getViewerCommentPolicy: vi.fn().mockResolvedValue(ANONYMOUS_POLICY),
      };
      const queryClient = new QueryClient();
      const props = { adapter, discussionId: DISCUSSION_ID, sessionKey: null };
      await prefetchThreadSpoolQueries(queryClient, props);
      expect(adapter.list).toHaveBeenCalledTimes(1);
      expect(adapter.getViewerCommentPolicy).toHaveBeenCalledTimes(1);
      expect(adapter.listFirstRepliesBatch).not.toHaveBeenCalled();

      const html = renderToString(<ThreadSpool {...props} queryClient={queryClient} />);
      expect(html).toContain("Root Author");
      expect(html).not.toContain("Loading comments..");
      expect(adapter.list).toHaveBeenCalledTimes(1);
      expect(adapter.getViewerCommentPolicy).toHaveBeenCalledTimes(1);
      expect(adapter.listFirstRepliesBatch).not.toHaveBeenCalled();
    });

    it("resolves a missing sessionKey to null like ThreadSpoolProvider", async () => {
      const adapter = {
        getViewerCommentPolicy: vi.fn().mockResolvedValue(ANONYMOUS_POLICY),
        list: vi.fn().mockResolvedValue(ROOT_PAGE),
        listFirstRepliesBatch: vi.fn().mockResolvedValue({}),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      };
      const queryClient = new QueryClient();

      await prefetchThreadSpoolQueries(queryClient, {
        adapter,
        discussionId: DISCUSSION_ID,
      });

      const policyCalls = adapter.getViewerCommentPolicy.mock.calls.length;

      const html = renderToString(
        <ThreadSpool
          adapter={adapter}
          discussionId={DISCUSSION_ID}
          queryClient={queryClient}
        />
      );

      // The policy was seeded under ["viewerPolicy", null] and the render
      // found it, so content shows without an extra policy fetch.
      expect(html).toContain("Root Author");
      expect(html).toContain("Add a comment...");
      expect(html).not.toContain("Loading comments..");
      expect(adapter.getViewerCommentPolicy.mock.calls.length).toBe(
        policyCalls
      );
    });
  });

  describe("subtrees", () => {
    it("renders the comment form for an anonymous viewer", () => {
      const html = renderSubtree(<CommentForm />);

      expect(html).toContain('aria-label="Comment form"');
      expect(html).toContain('placeholder="Name"');
      expect(html).toContain('placeholder="Add a comment..."');
      expect(html).toContain(">Post</button>");
    });

    it("renders the comment list with navigation, card, and replies", () => {
      const queryClient = new QueryClient();
      seedThreadSpoolCache(queryClient);

      const html = renderSubtree(
        <CommentList
          discussionId={DISCUSSION_ID}
          sortBy="newest"
          setSortBy={() => {}}
          page={1}
          setPage={() => {}}
          onTotalPagesChange={() => {}}
        />,
        queryClient
      );

      // Navigation
      expect(html).toContain("Newest");
      expect(html).toContain("Oldest");
      expect(html).toContain('aria-label="Previous page"');
      expect(html).toContain('aria-label="Next page"');
      // Top-level comment card
      expect(html).toContain("Root Author");
      expect(html).toContain("<p>Root comment</p>");
      expect(html).toContain(">Reply</button>");
      // Plain <ul> reply list
      expect(html).toContain("First reply");
      expect(html).toContain("Second reply");
    });

    it("renders a comment card in isolation", () => {
      const queryClient = new QueryClient();
      seedThreadSpoolCache(queryClient);

      const html = renderSubtree(<CommentCard view={rootComment} />, queryClient);

      expect(html).toContain("Root Author");
      expect(html).toContain("<p>Root comment</p>");
      expect(html).toContain('href="https://github.com/root-author"');
      expect(html).toContain(">Reply</button>");
    });

    it("escapes source-only comment markup during SSR", () => {
      const source = "<img src=x onerror=alert(1)> & source";
      const view = {
        ...rootComment,
        comment: {
          ...rootComment.comment,
          body: { source: { value: source, mimeType: "text/plain" } },
        },
      };

      const html = renderSubtree(<CommentCard view={view} />);

      expect(html).toContain("&lt;img src=x onerror=alert(1)&gt; &amp; source");
      expect(html).not.toContain(source);
    });

    it("renders the reply list as a plain <ul>", () => {
      const queryClient = new QueryClient();
      seedThreadSpoolCache(queryClient);

      const html = renderSubtree(
        <Replies
          parentId={ROOT_PARENT_ID}
          discussionId={DISCUSSION_ID}
          totalReplies={2}
          expanded
          setExpanded={() => {}}
        />,
        queryClient
      );

      expect(html).toContain("<ul>");
      expect(html).toContain("First reply");
      expect(html).toContain("Second reply");
      // The seeded page holds all replies, so no load-more affordance.
      expect(html).not.toContain("Load more replies");
    });

    it("renders the info button without opening the portal content", () => {
      const html = renderSubtree(<InfoButton>SSR tooltip body</InfoButton>);

      expect(html).toContain('aria-label="Information"');
      expect(html).not.toContain("SSR tooltip body");
    });
  });
});
