import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ThreadSpoolProvider } from "@/react/client/context/ThreadSpoolContext";
import { useCommentInput } from "@/react/client/hooks/useCommentInput";
import type { ThreadSpoolAdapter, ThreadSpoolViewer } from "@/core/types";

function createFakeAdapter(): ThreadSpoolAdapter {
  return {
    getViewerCommentPolicy: vi.fn(),
    list: vi.fn(),
    listFirstRepliesBatch: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  };
}

function createWrapper(viewer: ThreadSpoolViewer | null = null) {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <ThreadSpoolProvider
        adapter={createFakeAdapter()}
        sessionKey={null}
        viewer={viewer}
        config={{
          allowAnonymous: true,
          maxCommentLength: 100,
          maxDisplayNameLength: 40,
        }}
      >
        {children}
      </ThreadSpoolProvider>
    );
  };
}

describe("useCommentInput", () => {
  it("accepts a guest comment with content and a display name", () => {
    const { result } = renderHook(() => useCommentInput(), {
      wrapper: createWrapper(),
    });

    act(() => {
      result.current.setInput("Hello");
      result.current.setDisplayName("Guest");
    });

    expect(result.current.validateAll()).toBe(true);
  });

  it("reports a validation error when the guest name is missing", () => {
    const { result } = renderHook(() => useCommentInput(), {
      wrapper: createWrapper(),
    });

    act(() => {
      result.current.setInput("Hello");
    });

    act(() => {
      expect(result.current.validateAll()).toBe(false);
    });
    expect(result.current.errorMsg).toBe("Name cannot be empty");
  });

  it("does not require a guest display name for a signed-in viewer", () => {
    const { result } = renderHook(() => useCommentInput(), {
      wrapper: createWrapper({ displayName: "Signed In User" }),
    });

    act(() => {
      result.current.setInput("Hello");
    });

    expect(result.current.validateAll()).toBe(true);
  });
});
