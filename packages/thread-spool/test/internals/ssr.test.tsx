// @vitest-environment node
//
// SSR gate: every render in this file runs under a node-environment
// `renderToString`, where `window`, `document`, and `localStorage` are
// undefined by construction. Any module-evaluation or render-time access to
// a browser global throws and fails the suite.
//
import { makeViewer } from "../helpers/viewer";
import { noPostedReplies } from "@/react/ui/discussion/postedReplies";
import { describe, expect, it, vi } from "vitest";
import { renderToString } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { CacheTestProvider } from "../helpers/cache";
import { ThreadSpool, ThreadSpoolProvider } from "@/index";
import type { RootPage, ThreadSpoolAdapter, Viewer } from "@/core/types";
import { THREAD_SPOOL_DEFAULTS } from "@/core/defaults";
import { Composer } from "@/react/ui/forms/Composer";
import { DiscussionProvider } from "@/react/client/context/DiscussionContext";
import {
  DiscussionInteractionProvider,
  type DiscussionInteractionContextValue,
} from "@/react/ui/discussion/DiscussionInteractionContext";
import { threadSpoolKeys } from "@/react/client/queries";
import { commentNode } from "../fixtures/comments";
import { rootComment, replyOne, replyTwo } from "../fixtures/comments";

const DISCUSSION_ID = "ssr-discussion";
const SESSION_KEY = "ssr-session";
const ROOT_PARENT_ID = rootComment.comment.id;

const PREVIEW = { items: [commentNode(replyOne), commentNode(replyTwo)], continuation: null };
const ROOT_PAGE: RootPage = {
  items: [commentNode(rootComment, PREVIEW)],
  totalRootCount: 1,
  hasNextPage: false,
};

const ANONYMOUS_VIEWER: Viewer = makeViewer({ windowSeconds: 300 });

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

  queryClient.setQueryData(threadSpoolKeys.viewer(SESSION_KEY, DISCUSSION_ID), ANONYMOUS_VIEWER);

  queryClient.setQueryData(
    threadSpoolKeys.replyPages(DISCUSSION_ID, ROOT_PARENT_ID, THREAD_SPOOL_DEFAULTS.replyFetchSize),
    { pages: [PREVIEW], pageParams: [undefined] },
  );
}

/** Server rendering must never fetch, so every method throws with its name. */
function createUnreachableAdapter(): ThreadSpoolAdapter {
  const unreachable = (method: string) => () => {
    throw new Error(
      `ThreadSpoolAdapter.${method} was called during SSR render; ` +
        "server rendering must not fetch",
    );
  };

  return {
    getViewer: vi.fn(unreachable("getViewer")),
    getRoots: vi.fn(unreachable("getRoots")),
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
      session={{ sessionKey: SESSION_KEY, user: null }}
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
    // The import at the top of this file is the real check: loading must not need a browser.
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
          session: { sessionKey: SESSION_KEY, user: null },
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
  });
});
