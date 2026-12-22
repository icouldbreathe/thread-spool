import { rootResult } from "./fixtures/comments";
import { Component, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, within, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ThreadSpool, ThreadSpoolProvider, type ThreadSpoolAdapter } from "@/index";
import { rootComment } from "./fixtures/comments";
import { makeViewer } from "./helpers/viewer";

function adapter(text: string, moderator = false): ThreadSpoolAdapter {
  return {
    getRoots: vi.fn().mockResolvedValue(
      rootResult(
        [
          {
            ...rootComment,
            directReplyCount: 0,
            comment: {
              ...rootComment.comment,
              body: { source: { value: text, mimeType: "text/plain" } },
            },
          },
        ],
        1,
      ),
    ),
    getViewer: vi.fn().mockResolvedValue(makeViewer({ moderator, windowSeconds: 300 })),
    getReplies: vi.fn().mockResolvedValue({ items: [], continuation: null }),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  };
}

class AdapterErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state: { error: Error | null } = { error: null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    return this.state.error ? <p role="alert">{this.state.error.message}</p> : this.props.children;
  }
}

describe("provider cache lifetime", () => {
  it("isolates identical discussion and session keys across providers and ignores a host cache", async () => {
    const hostClient = new QueryClient({ defaultOptions: { queries: { enabled: false } } });
    hostClient.setQueryData(["comments", "same", "newest", 1, 10], rootResult([rootComment], 1));

    const { container } = render(
      <QueryClientProvider client={hostClient}>
        <ThreadSpool adapter={adapter("Backend A", true)} discussionId="same" />
        <ThreadSpoolProvider
          adapter={adapter("Backend B")}
          session={{ sessionKey: null, user: null }}
        >
          <ThreadSpool discussionId="same" />
        </ThreadSpoolProvider>
      </QueryClientProvider>,
    );

    await screen.findByText("Backend A");
    await screen.findByText("Backend B");

    const sections = container.querySelectorAll("section");

    expect(await within(sections[0]).findByRole("button", { name: "Edit" })).toBeInTheDocument();
    expect(within(sections[1]).queryByRole("button", { name: "Edit" })).toBeNull();
    expect(screen.queryByText("Root comment")).toBeNull();

    hostClient.clear();
  });

  it("reads the viewer once per discussion and session without rereading comments", async () => {
    const backend = adapter("Shared content");
    const viewer = vi.mocked(backend.getViewer);
    let moderator = false;

    viewer.mockImplementation(async () => makeViewer({ moderator, windowSeconds: 300 }));

    const view = (sessionKey: string | null) => (
      <ThreadSpoolProvider adapter={backend} session={{ sessionKey, user: null }}>
        <ThreadSpool discussionId="one" />
        <ThreadSpool discussionId="two" />
      </ThreadSpoolProvider>
    );

    const { rerender } = render(view(null));
    await waitFor(() => expect(screen.getAllByText("Shared content")).toHaveLength(2));
    await waitFor(() => expect(viewer).toHaveBeenCalledTimes(2));
    expect(viewer).toHaveBeenCalledWith(expect.objectContaining({ discussionId: "one" }));
    expect(viewer).toHaveBeenCalledWith(expect.objectContaining({ discussionId: "two" }));

    moderator = true;
    rerender(view("signed-in"));
    await waitFor(() => expect(screen.getAllByRole("button", { name: "Edit" })).toHaveLength(2));
    expect(viewer).toHaveBeenCalledTimes(4);
    expect(backend.getRoots).toHaveBeenCalledTimes(2);

    rerender(view(null));
    await waitFor(() => expect(screen.queryAllByRole("button", { name: "Edit" })).toHaveLength(0));
    expect(viewer).toHaveBeenCalledTimes(4);
    expect(backend.getRoots).toHaveBeenCalledTimes(2);
  }, 15000);

  it.each(["self-contained", "surrounding"])(
    "retains input and data across session/config/presentation updates and resets on a keyed backend remount in %s mode",
    async (mode) => {
      const first = adapter("Backend A");
      const replacement = adapter("Backend B");

      const view = (backend: ThreadSpoolAdapter, key: string, changed = false) =>
        mode === "self-contained" ? (
          <ThreadSpool
            key={key}
            adapter={backend}
            discussionId="same"
            session={{ sessionKey: changed ? "signed-in" : null, user: null }}
            config={{ allowAnonymous: true, maxCommentLength: changed ? 1000 : 5000 }}
            classNames={{ root: changed ? "updated" : "initial" }}
          />
        ) : (
          <ThreadSpoolProvider
            key={key}
            adapter={backend}
            session={{ sessionKey: changed ? "signed-in" : null, user: null }}
            config={{ allowAnonymous: true, maxCommentLength: changed ? 1000 : 5000 }}
          >
            <ThreadSpool
              discussionId="same"
              classNames={{ root: changed ? "updated" : "initial" }}
            />
          </ThreadSpoolProvider>
        );

      const { rerender } = render(view(first, "a"));
      await screen.findByText("Backend A");
      fireEvent.change(screen.getByRole("textbox", { name: "Comment text" }), {
        target: { value: "Keep input" },
      });
      rerender(view(first, "a", true));
      expect(screen.getByRole("textbox", { name: "Comment text" })).toHaveValue("Keep input");
      expect(screen.getByText("Backend A")).toBeInTheDocument();
      expect(first.getRoots).toHaveBeenCalledTimes(1);

      rerender(view(replacement, "b"));
      await screen.findByText("Backend B");
      expect(screen.getByRole("textbox", { name: "Comment text" })).toHaveValue("");
      expect(screen.queryByText("Backend A")).toBeNull();
      expect(replacement.getViewer).toHaveBeenCalledTimes(1);
      expect(replacement.getRoots).toHaveBeenCalledTimes(1);
    },
  );

  it.each(["self-contained", "surrounding"])(
    "rejects a new adapter reference on a surviving provider in %s mode",
    async (mode) => {
      const first = adapter("Backend A");
      const diagnostic =
        "ThreadSpoolProvider adapter cannot change during its lifetime. Remount ThreadSpoolProvider (or the self-contained ThreadSpool) with a new key to use a different adapter.";
      const report = vi.spyOn(console, "error").mockImplementation(() => {});

      const view = (backend: ThreadSpoolAdapter) => (
        <AdapterErrorBoundary>
          {mode === "self-contained" ? (
            <ThreadSpool adapter={backend} discussionId="same" />
          ) : (
            <ThreadSpoolProvider adapter={backend} session={{ sessionKey: null, user: null }}>
              <ThreadSpool discussionId="same" />
            </ThreadSpoolProvider>
          )}
        </AdapterErrorBoundary>
      );

      try {
        const { rerender } = render(view(first));
        await screen.findByText("Backend A");
        rerender(view({ ...first }));
        expect(screen.getByRole("alert")).toHaveTextContent(diagnostic);
        expect(report.mock.calls.length).toBeGreaterThan(0);

        for (const call of report.mock.calls) {
          expect(call).toEqual(
            expect.arrayContaining([expect.objectContaining({ message: diagnostic })]),
          );
        }

        expect(first.getRoots).toHaveBeenCalledTimes(1);
      } finally {
        report.mockRestore();
      }
    },
  );

  it("names the missing adapter of a provider", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    // @ts-expect-error A host without types can leave it out.
    expect(() => render(<ThreadSpoolProvider />)).toThrow("requires an adapter");
  });

  it("reads nothing again when the reader returns to the tab, however stale", async () => {
    const backend = adapter("Backend A");
    const config = { commentsStaleTimeMs: 0, viewerCacheTimeMs: 0 };
    render(<ThreadSpool adapter={backend} discussionId="same" config={config} />);
    await screen.findByText("Backend A");

    await waitFor(() => expect(backend.getViewer).toHaveBeenCalled());
    const reads = () =>
      vi.mocked(backend.getRoots).mock.calls.length +
      vi.mocked(backend.getViewer).mock.calls.length;
    await act(async () => new Promise((done) => setTimeout(done, 20)));
    const before = reads();

    await act(async () => {
      window.dispatchEvent(new Event("visibilitychange"));
      window.dispatchEvent(new Event("focus"));
      await new Promise((done) => setTimeout(done, 20));
    });
    expect(reads()).toBe(before);
  });

  it.each([
    ["by default", undefined, 30, 300],
    ["as the host sets it", { commentsStaleTimeMs: 5_000, viewerCacheTimeMs: 10_000 }, 5, 10],
  ])("reads each kind again once stale, %s", async (_name, config, comments, viewer) => {
    vi.useFakeTimers({ toFake: ["Date"] });
    try {
      const backend = adapter("Backend A");
      const reads = () => [
        vi.mocked(backend.getRoots).mock.calls.length,
        vi.mocked(backend.getViewer).mock.calls.length,
      ];
      const view = (key: number) => (
        <ThreadSpoolProvider adapter={backend} config={config}>
          <ThreadSpool key={key} discussionId="same" />
        </ThreadSpoolProvider>
      );
      const { rerender } = render(view(0));
      await screen.findByText("Backend A");
      const start = Date.now();

      const reopenAt = async (key: number, seconds: number) => {
        vi.setSystemTime(start + seconds * 1000);
        await act(async () => rerender(view(key)));
        // What was read before shows meanwhile.
        expect(screen.getByText("Backend A")).toBeInTheDocument();
      };
      await reopenAt(1, comments - 1);
      expect(reads()).toEqual([1, 1]);
      await reopenAt(2, comments + 1);
      expect(reads()).toEqual([2, 1]);
      await reopenAt(3, viewer + 1);
      expect(reads()[1]).toBe(2);
    } finally {
      vi.useRealTimers();
    }
  });
});
