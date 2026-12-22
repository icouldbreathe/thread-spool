import { makeViewer } from "../helpers/viewer";
import { commentNode } from "../fixtures/comments";
import { rootResult } from "../fixtures/comments";
import { act, waitFor } from "@testing-library/react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { ThreadSpool, ThreadSpoolProvider, type RootPage, type ThreadSpoolAdapter } from "@/index";
import { rootComment, replyOne } from "../fixtures/comments";
import { SessionControls } from "@/react/ui/session/SessionControls";
import { SessionProvider } from "@/react/client/context/SessionContext";

it.each(["self-contained", "surrounding"])(
  "hydrates the skeleton and loads browser content in %s mode",
  async (mode) => {
    let resolvePage!: (page: RootPage) => void;
    const page = new Promise<RootPage>((resolve) => {
      resolvePage = resolve;
    });

    const adapter: ThreadSpoolAdapter = {
      getRoots: vi.fn().mockReturnValue(page),
      getViewer: vi.fn().mockResolvedValue(makeViewer({ windowSeconds: 300 })),
      getReplies: vi.fn().mockResolvedValue({ items: [commentNode(replyOne)], continuation: null }),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    };

    const props = {
      adapter,
      discussionId: "hydration",
      session: { sessionKey: null, user: null },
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
    expect(container.textContent).toContain("Loading comments");
    expect(adapter.getRoots).not.toHaveBeenCalled();
    expect(adapter.getViewer).not.toHaveBeenCalled();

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
        resolvePage(
          rootResult([rootComment], 1, 1, { items: [commentNode(replyOne)], continuation: null }),
        );
      });

      await waitFor(() => expect(container.textContent).toContain("Root comment"));
      await waitFor(() => expect(container.textContent).toContain("First reply"));
      expect(container.textContent).not.toContain("Loading comments");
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

const viewerControls = (avatarUrl?: string) => (
  <SessionProvider
    session={{ sessionKey: "ada", user: { displayName: "ada lovelace", avatarUrl } }}
  >
    <SessionControls />
  </SessionProvider>
);

it("asks again for a server-rendered picture that failed before hydration", async () => {
  const url = "https://example.com/gone.png";
  const container = document.createElement("div");

  container.innerHTML = renderToString(viewerControls(url));
  document.body.append(container);

  // What a browser reports for an image that has already failed.
  const complete = vi.spyOn(HTMLImageElement.prototype, "complete", "get").mockReturnValue(true);
  const width = vi.spyOn(HTMLImageElement.prototype, "naturalWidth", "get").mockReturnValue(0);
  const source = vi.spyOn(HTMLImageElement.prototype, "src", "set");

  const root = await act(async () => hydrateRoot(container, viewerControls(url)));

  expect(source).toHaveBeenCalledWith(url);

  act(() => root.unmount());
  container.remove();
  complete.mockRestore();
  width.mockRestore();
  source.mockRestore();
});
