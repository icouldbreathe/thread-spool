// @vitest-environment node
//
// SSR gate: every render in this file runs under a node-environment
// `renderToString`, where `window`, `document`, and `localStorage` are
// undefined by construction. Any module-evaluation or render-time access to
// a browser global throws and fails the suite.
//
import { noPostedReplies } from "@/react/ui/discussion/postedReplies";
import { describe, expect, it, vi } from "vitest";
import { renderToString } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { CacheTestProvider } from "./helpers/cache";
import { ThreadSpool, ThreadSpoolProvider } from "@/index";
import type { RootCommentPage, ThreadSpoolAdapter, ViewerCommentPolicy } from "@/core/types";
import { THREAD_SPOOL_DEFAULTS } from "@/core/defaults";
import { Composer } from "@/react/ui/forms/Composer";
import CommentFeed from "@/react/ui/comments/CommentFeed";
import CommentCard from "@/react/ui/comments/card/CommentCard";
import Replies from "@/react/ui/comments/thread/Replies";
import { DiscussionProvider } from "@/react/client/context/DiscussionContext";
import {
  DiscussionInteractionProvider,
  type DiscussionInteractionContextValue,
} from "@/react/ui/discussion/DiscussionInteractionContext";
import { threadSpoolKeys } from "@/react/client/queries";
import { commentNode } from "./fixtures/comments";
import { rootComment, replyOne, replyTwo } from "./fixtures/comments";

const DISCUSSION_ID = "ssr-discussion";
const SESSION_KEY = "ssr-session";
const ROOT_PARENT_ID = rootComment.comment.id;

const PREVIEW = { items: [commentNode(replyOne), commentNode(replyTwo)], continuation: null };
const ROOT_PAGE: RootCommentPage = {
  items: [commentNode(rootComment, PREVIEW)],
  totalRootCount: 1,
  hasNextPage: false,
};

const ANONYMOUS_POLICY: ViewerCommentPolicy = {
  viewerId: null,
  canModerate: false,
  editWindowSeconds: 300,
};

function seedThreadSpoolCache(queryClient: QueryClient): void {
  queryClient.setQueryData(
    threadSpoolKeys.rootPage({
      discussionId: DISCUSSION_ID,
      sortBy: "newest",
      page: 1,
      limit: THREAD_SPOOL_DEFAULTS.commentsPerPage,
      previewLimit: 3,
    }),
    ROOT_PAGE,
  );
  queryClient.setQueryData(threadSpoolKeys.viewerPolicy(SESSION_KEY), ANONYMOUS_POLICY);
  queryClient.setQueryData(
    threadSpoolKeys.replyPages(DISCUSSION_ID, ROOT_PARENT_ID, THREAD_SPOOL_DEFAULTS.replyFetchSize),
    { pages: [PREVIEW], pageParams: [undefined] },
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
        "server rendering must not fetch",
    );
  };

  return {
    getViewerCommentPolicy: vi.fn(unreachable("getViewerCommentPolicy")),
    getRootComments: vi.fn(unreachable("getRootComments")),
    getReplies: vi.fn(unreachable("getReplies")),
    create: vi.fn(unreachable("create")),
    update: vi.fn(unreachable("update")),
    delete: vi.fn(unreachable("delete")),
  };
}

function createDiscussionInteractionValue(): DiscussionInteractionContextValue {
  return {
    onCommentCreated: () => {},
    onHighlightShown: () => {},
    onHighlightEnd: () => {},
    highlightedCommentId: null,
    postedReplies: noPostedReplies,
    onCommentUpdated: () => {},
    onCommentDeleted: () => {},
  };
}

function renderSubtree(ui: ReactNode, queryClient?: QueryClient): string {
  return renderToString(
    <CacheTestProvider
      adapter={createUnreachableAdapter()}
      session={{ sessionKey: SESSION_KEY, viewer: null }}
      queryClient={queryClient ?? new QueryClient()}
    >
      <DiscussionProvider value={{ discussionId: DISCUSSION_ID }}>
        <DiscussionInteractionProvider value={createDiscussionInteractionValue()}>
          {ui}
        </DiscussionInteractionProvider>
      </DiscussionProvider>
    </CacheTestProvider>,
  );
}

describe("SSR (node environment)", () => {
  it("imports the package entry under node without browser globals", () => {
    // The import at the top of this file is the module-evaluation check;
    // assert the public API is intact.
    expect(typeof ThreadSpool).toBe("function");
    expect(typeof ThreadSpoolProvider).toBe("function");
  });

  describe("<ThreadSpool> full render", () => {
    it.each(["self-contained", "surrounding"])(
      "renders the skeleton without fetching or using a warmed host cache in %s mode",
      (mode) => {
        const adapter = createUnreachableAdapter();
        const hostClient = new QueryClient();
        seedThreadSpoolCache(hostClient);
        const props = {
          adapter,
          session: { sessionKey: SESSION_KEY, viewer: null },
          discussionId: DISCUSSION_ID,
        };

        const html = renderToString(
          <QueryClientProvider client={hostClient}>
            {mode === "self-contained" ? (
              <ThreadSpool {...props} />
            ) : (
              <ThreadSpoolProvider {...props}>
                <ThreadSpool discussionId={DISCUSSION_ID} />
              </ThreadSpoolProvider>
            )}
          </QueryClientProvider>,
        );
        expect(html).toContain("Comments");
        expect(html).toContain("Loading comments");
        expect(html).not.toContain("Root Author");
        for (const method of Object.values(adapter)) expect(method).not.toHaveBeenCalled();
        hostClient.clear();
      },
    );
  });

  describe("subtrees", () => {
    it("renders the comment form for an anonymous viewer", () => {
      const html = renderSubtree(<Composer />);

      expect(html).toContain('aria-label="Comment form"');
      // Guests cannot post by default, so the writing line is locked and asks for a sign-in.
      expect(html).toContain('placeholder="Sign in to post"');
      expect(html).not.toContain('placeholder="Write a comment…"');
      expect(html).toContain(">Post</button>");
    });

    it("renders the comment feed with navigation, card, and replies", () => {
      const queryClient = new QueryClient();
      seedThreadSpoolCache(queryClient);

      const html = renderSubtree(
        <CommentFeed sortBy="newest" setSortBy={() => {}} page={1} setPage={() => {}} />,
        queryClient,
      );

      // Navigation
      expect(html).toContain("Newest");
      expect(html).toContain("Oldest");
      // One page of comments draws no pager
      expect(html).not.toContain('aria-label="Previous page"');
      expect(html).not.toContain('aria-label="Next page"');
      // Top-level comment card
      expect(html).toContain("Root Author");
      expect(html).toContain("<p>Root comment</p>");
      // Guests cannot post by default, so there is nothing to reply with.
      expect(html).not.toContain(">Reply</button>");
      // Plain <ul> reply list
      expect(html).toContain("First reply");
      expect(html).toContain("Second reply");
    });

    it("renders a comment card in isolation", () => {
      const queryClient = new QueryClient();
      seedThreadSpoolCache(queryClient);

      const html = renderSubtree(
        <CommentCard node={{ kind: "comment", view: rootComment, replies: null }} />,
        queryClient,
      );

      expect(html).toContain("Root Author");
      expect(html).toContain("<p>Root comment</p>");
      expect(html).toContain('href="https://github.com/root-author"');
      expect(html).not.toContain(">Reply</button>");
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

      const html = renderSubtree(
        <CommentCard node={{ kind: "comment", view: view, replies: null }} />,
      );

      expect(html).toContain("&lt;img src=x onerror=alert(1)&gt; &amp; source");
      expect(html).not.toContain(source);
    });

    it("renders the reply list as a plain <ul>", () => {
      const queryClient = new QueryClient();
      seedThreadSpoolCache(queryClient);

      const html = renderSubtree(
        <Replies
          parentId={ROOT_PARENT_ID}
          directReplyCount={2}
          preview={PREVIEW}
          depth={0}
          active
          expanded
          setExpanded={() => {}}
        />,
        queryClient,
      );

      expect(html).toContain("<ul>");
      expect(html).toContain("First reply");
      expect(html).toContain("Second reply");
      // The seeded page holds all replies, so no load-more affordance.
      expect(html).not.toContain("Load more replies");
      // Strokes are markup and geometry is CSS, so the server already draws the lines:
      // the first paint has them, and nothing waits for hydration to measure.
      expect(html).toContain('data-thread-draw="stem"');
      expect(html).toContain('data-thread-draw="stem elbow"');
      expect(html).toContain('data-thread-draw="elbow"');
      expect(html).toContain("data-thread-line-hit");
    });
  });
});
