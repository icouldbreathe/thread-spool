import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ThreadSpoolProvider } from "@/react/client/context/ThreadSpoolContext";
import { useCommentInput } from "@/react/client/hooks/useCommentInput";
import type {
  ThreadSpoolAdapter,
  ThreadSpoolConfig,
  ThreadSpoolViewer,
} from "@/core/types";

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

function createWrapper(
  viewer: ThreadSpoolViewer | null = null,
  config: Partial<ThreadSpoolConfig> = {}
) {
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
          ...config,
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

  describe("drafts", () => {
    const draftKey = (discussionId: string) =>
      `thread-spool:draft:${discussionId}`;

    it("restores a saved draft for its discussion on mount", () => {
      localStorage.setItem(
        draftKey("post-1"),
        JSON.stringify({ input: "Saved text", displayName: "Saver" })
      );

      const { result } = renderHook(
        () => useCommentInput({ draftEnabled: true, discussionId: "post-1" }),
        { wrapper: createWrapper() }
      );

      expect(result.current.input).toBe("Saved text");
      expect(result.current.displayName).toBe("Saver");
    });

    it("leaves the stored draft intact while restoring it on mount", () => {
      const saved = JSON.stringify({
        input: "Saved text",
        displayName: "Saver",
      });
      localStorage.setItem(draftKey("post-1"), saved);

      // The pre-restore state must never reach storage. A delete here destroys
      // the draft and a blank write here clobbers it; today both are only
      // survivable because a follow-up render happens to rewrite them, which
      // is incidental rather than guaranteed.
      const removeItemSpy = vi.spyOn(Storage.prototype, "removeItem");

      try {
        renderHook(
          () =>
            useCommentInput({ draftEnabled: true, discussionId: "post-1" }),
          { wrapper: createWrapper() }
        );

        expect(removeItemSpy).not.toHaveBeenCalled();
        expect(localStorage.getItem(draftKey("post-1"))).toBe(saved);
      } finally {
        removeItemSpy.mockRestore();
      }
    });

    it("preserves a display-name-only draft when a signed-in viewer mounts it", () => {
      // A signed-in viewer does not restore displayName, and the empty input
      // restores to the value it already holds, so this draft produces no
      // state change and therefore no follow-up write. Any pre-restore write
      // during mount would be the last write and would destroy the draft.
      const saved = JSON.stringify({ input: "", displayName: "Alice" });
      localStorage.setItem(draftKey("post-1"), saved);

      renderHook(
        () => useCommentInput({ draftEnabled: true, discussionId: "post-1" }),
        { wrapper: createWrapper({ displayName: "Signed In User" }) }
      );

      expect(localStorage.getItem(draftKey("post-1"))).toBe(saved);
    });

    it("does not restore a draft saved under another discussion", () => {
      localStorage.setItem(
        draftKey("post-1"),
        JSON.stringify({ input: "Other draft", displayName: "Saver" })
      );

      const { result } = renderHook(
        () => useCommentInput({ draftEnabled: true, discussionId: "post-2" }),
        { wrapper: createWrapper() }
      );

      expect(result.current.input).toBe("");
      // The other discussion's draft is untouched by this form.
      expect(JSON.parse(localStorage.getItem(draftKey("post-1"))!)).toMatchObject({
        input: "Other draft",
      });
    });

    it("persists input and display name under the discussion-scoped key", () => {
      const { result } = renderHook(
        () => useCommentInput({ draftEnabled: true, discussionId: "post-1" }),
        { wrapper: createWrapper() }
      );

      act(() => {
        result.current.setInput("Drafting...");
        result.current.setDisplayName("Guest");
      });

      expect(JSON.parse(localStorage.getItem(draftKey("post-1"))!)).toMatchObject({
        input: "Drafting...",
        displayName: "Guest",
      });
    });

    it("does not persist drafts when draftsEnabled is false", () => {
      const { result } = renderHook(
        () => useCommentInput({ draftEnabled: true, discussionId: "post-1" }),
        { wrapper: createWrapper(null, { draftsEnabled: false }) }
      );

      act(() => {
        result.current.setInput("No drafts here");
      });

      expect(localStorage.getItem(draftKey("post-1"))).toBeNull();
    });

    it("ignores a corrupted saved draft", () => {
      localStorage.setItem(draftKey("post-1"), "{not json");

      const { result } = renderHook(
        () => useCommentInput({ draftEnabled: true, discussionId: "post-1" }),
        { wrapper: createWrapper() }
      );

      expect(result.current.input).toBe("");
    });

    it("degrades to a silent no-op when storage is blocked", () => {
      const setItemSpy = vi
        .spyOn(Storage.prototype, "setItem")
        .mockImplementation(() => {
          throw new Error("SecurityError: storage blocked");
        });
      const getItemSpy = vi
        .spyOn(Storage.prototype, "getItem")
        .mockImplementation(() => {
          throw new Error("SecurityError: storage blocked");
        });

      try {
        const { result } = renderHook(
          () => useCommentInput({ draftEnabled: true, discussionId: "post-1" }),
          { wrapper: createWrapper() }
        );

        expect(() =>
          act(() => {
            result.current.setInput("Hello");
          })
        ).not.toThrow();
        expect(result.current.input).toBe("Hello");
      } finally {
        setItemSpy.mockRestore();
        getItemSpy.mockRestore();
      }
    });
  });
});
