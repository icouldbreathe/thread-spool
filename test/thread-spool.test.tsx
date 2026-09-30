import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ThreadSpool, ThreadSpoolProvider } from "@/index";
import type { ThreadSpoolAdapter } from "@/core/types";

import { rootComment } from "./fixtures/comments";

function createFakeAdapter(overrides: Partial<ThreadSpoolAdapter> = {}): ThreadSpoolAdapter {
  return {
    getViewerCommentPolicy: vi.fn().mockResolvedValue({
      identity: null,
      canModerate: false,
      editWindowSeconds: 900,
    }),
    list: vi.fn().mockResolvedValue({
      comments: [rootComment],
      page: 1,
      totalPages: 1,
    }),
    listFirstRepliesBatch: vi.fn().mockResolvedValue({}),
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
        sessionKey="test-session"
        discussionId="test-discussion"
      />
    );

    // Initial render shows comments header and loading/mounted UI
    expect(screen.getByText("Comments")).toBeInTheDocument();

    await waitFor(() => {
      expect(adapter.getViewerCommentPolicy).toHaveBeenCalled();
      expect(adapter.list).toHaveBeenCalledWith(
        expect.objectContaining({
          discussionId: "test-discussion",
          page: 1,
        })
      );
    });
  });

  it("renders when wrapped in an external ThreadSpoolProvider", async () => {
    const adapter = createFakeAdapter();

    render(
      <ThreadSpoolProvider
        adapter={adapter}
        sessionKey="test-session"
        config={{ allowAnonymous: true }}
      >
        <ThreadSpool discussionId="test-discussion" />
      </ThreadSpoolProvider>
    );

    expect(screen.getByText("Comments")).toBeInTheDocument();

    await waitFor(() => {
      expect(adapter.getViewerCommentPolicy).toHaveBeenCalled();
      expect(adapter.list).toHaveBeenCalledWith(
        expect.objectContaining({
          discussionId: "test-discussion",
          page: 1,
        })
      );
    });
  });
});
