import { act, waitFor } from "@testing-library/react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { expect, it, vi } from "vitest";
import {
  ThreadSpool,
  ThreadSpoolProvider,
  type CommentPage,
  type ThreadSpoolAdapter,
} from "@/index";
import { rootComment, replyOne } from "./fixtures/comments";

it.each(["self-contained", "surrounding"])(
  "hydrates the skeleton and loads browser content in %s mode",
  async (mode) => {
    let resolvePage!: (page: CommentPage) => void;
    const page = new Promise<CommentPage>((resolve) => {
      resolvePage = resolve;
    });
    const adapter: ThreadSpoolAdapter = {
      list: vi.fn().mockReturnValue(page),
      getViewerCommentPolicy: vi
        .fn()
        .mockResolvedValue({ identity: null, canModerate: false, editWindowSeconds: 300 }),
      listFirstRepliesBatch: vi
        .fn()
        .mockResolvedValue({ "root-1": { comments: [replyOne], page: 1, totalPages: 1 } }),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    };
    const props = {
      adapter,
      discussionId: "hydration",
      sessionKey: null,
      config: { allowAnonymous: true },
    };
    const element =
      mode === "self-contained" ? (
        <ThreadSpool {...props} />
      ) : (
        <ThreadSpoolProvider {...props}>
          <ThreadSpool discussionId="hydration" />
        </ThreadSpoolProvider>
      );
    const container = document.createElement("div");
    document.body.appendChild(container);
    container.innerHTML = renderToString(element);
    expect(container.textContent).toContain("Loading comments..");
    expect(adapter.list).not.toHaveBeenCalled();
    expect(adapter.getViewerCommentPolicy).not.toHaveBeenCalled();
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    const onRecoverableError = vi.fn();
    let root: Root | undefined;
    try {
      await act(async () => {
        root = hydrateRoot(container, element, { onRecoverableError });
      });
      const hydrationWarnings = consoleError.mock.calls
        .map((args) => String(args[0]))
        .filter((message) => /hydrated|didn't match/i.test(message));
      expect(hydrationWarnings).toEqual([]);
      await act(async () => {
        resolvePage({ comments: [rootComment], page: 1, totalPages: 1 });
      });
      await waitFor(() => expect(container.textContent).toContain("Root comment"));
      await waitFor(() => expect(container.textContent).toContain("First reply"));
      expect(container.textContent).not.toContain("Loading comments..");
      expect(onRecoverableError).not.toHaveBeenCalled();
    } finally {
      consoleError.mockRestore();
      await act(async () => {
        root?.unmount();
      });
      container.remove();
    }
  },
);
