import { makeViewer } from "./helpers/viewer";
import { rootResult } from "./fixtures/comments";
import { QueryClient } from "@tanstack/react-query";
import { CachedDiscussion } from "./helpers/cache";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ThreadSpool, ThreadSpoolProvider } from "@/index";
import { ThreadSpoolError } from "@/core/errors";
import type { ThreadSpoolAdapter } from "@/core/types";

import { rootComment } from "./fixtures/comments";

function createFakeAdapter(overrides: Partial<ThreadSpoolAdapter> = {}): ThreadSpoolAdapter {
  return {
    getViewer: vi.fn().mockResolvedValue(makeViewer({ windowSeconds: 900 })),
    getRoots: vi.fn().mockResolvedValue(rootResult([rootComment], 1)),
    getReplies: vi.fn().mockResolvedValue({ items: [], continuation: null }),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    ...overrides,
  };
}

describe("ThreadSpool component", () => {
  it("renders with self-contained convenience overload (adapter prop)", async () => {
    const adapter = createFakeAdapter();

    render(
      <ThreadSpool
        adapter={adapter}
        session={{ sessionKey: "test-session", user: null }}
        discussionId="test-discussion"
      />,
    );

    expect(screen.getByRole("region", { name: "Comments" })).toBeInTheDocument();

    await waitFor(() => {
      expect(adapter.getViewer).toHaveBeenCalled();

      expect(adapter.getRoots).toHaveBeenCalledWith(
        expect.objectContaining({
          discussionId: "test-discussion",
          page: 1,
        }),
      );
    });

    await waitFor(() => {
      expect(screen.getByText("Root comment")).toBeInTheDocument();
    });
    expect(adapter.getRoots).toHaveBeenCalledTimes(1);
  });

  it("renders when wrapped in an external ThreadSpoolProvider", async () => {
    const adapter = createFakeAdapter();

    render(
      <ThreadSpoolProvider
        adapter={adapter}
        session={{ sessionKey: "test-session", user: null }}
        config={{ allowAnonymous: true }}
      >
        <ThreadSpool discussionId="test-discussion" />
      </ThreadSpoolProvider>,
    );

    expect(screen.getByRole("region", { name: "Comments" })).toBeInTheDocument();

    await waitFor(() => {
      expect(adapter.getViewer).toHaveBeenCalled();

      expect(adapter.getRoots).toHaveBeenCalledWith(
        expect.objectContaining({
          discussionId: "test-discussion",
          page: 1,
        }),
      );
    });
  });

  it("keeps request failures local even with internal throwOnError enabled", async () => {
    const getRoots = vi.fn().mockRejectedValue(new ThreadSpoolError("unavailable"));
    const adapter = createFakeAdapter({ getRoots });
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, throwOnError: true } },
    });

    render(
      <CachedDiscussion
        adapter={adapter}
        session={{ sessionKey: "test-session", user: null }}
        discussionId="test-discussion"
        queryClient={queryClient}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText("Try again")).toBeInTheDocument();
    });

    act(() => {
      screen.getByText("Try again").click();
    });

    expect(screen.queryByText("We couldn’t display the discussion. Please try again.")).toBeNull();
    await waitFor(() => expect(getRoots).toHaveBeenCalledTimes(2));
    expect(screen.queryByText("Root comment")).toBeNull();
  });
});

it.each([
  new Error("private backend detail"),
  new DOMException("private backend detail", "AbortError"),
])(
  "shows local mutation feedback and retains input for independent failures: %s",
  async (error) => {
    const report = vi.spyOn(console, "error").mockImplementation(() => {});
    const adapter = createFakeAdapter({ create: vi.fn().mockRejectedValue(error) });

    render(
      <ThreadSpool
        adapter={adapter}
        session={{ sessionKey: null, user: null }}
        discussionId="post-1"
        config={{ allowAnonymous: true }}
      />,
    );

    const input = await screen.findByRole("textbox", { name: "Comment text" });
    fireEvent.change(input, { target: { value: "Unsaved comment" } });
    fireEvent.change(screen.getByRole("textbox", { name: "Name" }), { target: { value: "Guest" } });
    fireEvent.submit(screen.getByRole("form", { name: "Comment form" }));
    await screen.findByText(
      "Something went wrong while posting. Check the discussion before trying again.",
    );
    expect(input).toHaveValue("Unsaved comment");
    expect(screen.queryByText("private backend detail")).toBeNull();
    expect(report).toHaveBeenCalledWith("Failed to post comment:", error);
  },
);

it.each([null, "private failure", new DOMException("cancelled", "AbortError")])(
  "handles nonstandard read rejection without leaking it: %s",
  async (error) => {
    const adapter = createFakeAdapter({ getRoots: vi.fn().mockRejectedValue(error) });
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    render(
      <CachedDiscussion
        adapter={adapter}
        session={{ sessionKey: null, user: null }}
        discussionId="post-1"
        queryClient={queryClient}
      />,
    );

    await waitFor(() => expect(adapter.getRoots).toHaveBeenCalled());

    await screen.findByText("We couldn’t load comments. Please try again.");
  },
);

it("retains the discussion when the viewer fails under internal boundary defaults", async () => {
  const adapter = createFakeAdapter({
    getViewer: vi.fn().mockRejectedValue(new Error("viewer failure")),
  });
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, throwOnError: true } },
  });

  render(
    <CachedDiscussion
      adapter={adapter}
      session={{ sessionKey: null, user: null }}
      discussionId="post-1"
      queryClient={queryClient}
    />,
  );

  await screen.findByText("Root comment");
  await waitFor(() => expect(adapter.getViewer).toHaveBeenCalled());
  expect(screen.queryByText("We couldn’t display the discussion. Please try again.")).toBeNull();
  expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Delete" })).toBeNull();
});
