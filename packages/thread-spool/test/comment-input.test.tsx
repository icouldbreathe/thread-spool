import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ThreadSpoolProvider } from "@/react/ThreadSpoolProvider";
import { useCommentInput } from "@/react/ui/forms/layout/useCommentInput";
import type { ThreadSpoolAdapter, ThreadSpoolConfig, ThreadSpoolUser } from "@/core/types";

function createFakeAdapter(): ThreadSpoolAdapter {
  return {
    getViewer: vi.fn(),
    getRoots: vi.fn(),
    getReplies: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  };
}

function createWrapper(
  user: ThreadSpoolUser | null = null,
  config: Partial<ThreadSpoolConfig> = {},
) {
  const adapter = createFakeAdapter();
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <ThreadSpoolProvider
        adapter={adapter}
        session={{ sessionKey: null, user }}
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
  it.each([
    { config: undefined, allowed: false },
    { config: {}, allowed: false },
    { config: { allowAnonymous: true }, allowed: true },
    { config: { allowAnonymous: false }, allowed: false },
  ])("requires explicit guest opt-in with config $config", ({ config, allowed }) => {
    const adapter = createFakeAdapter();
    const { result } = renderHook(
      () => useCommentInput({ initialInput: "Hello", defaultDisplayName: "Guest" }),
      {
        wrapper: ({ children }) => (
          <ThreadSpoolProvider
            adapter={adapter}
            session={{ sessionKey: null, user: null }}
            config={config}
          >
            {children}
          </ThreadSpoolProvider>
        ),
      },
    );

    act(() => {
      expect(result.current.validateAll()).toBe(allowed);
    });
    expect(result.current.errorMsg).toBe(allowed ? null : "You must sign in to post a comment");
  });

  it("accepts a guest comment with content and a display name", () => {
    const { result } = renderHook(() => useCommentInput(), {
      wrapper: createWrapper(),
    });

    act(() => {
      result.current.setInput("Hello");
      result.current.setDisplayName("Guest");
    });

    act(() => {
      expect(result.current.validateAll()).toBe(true);
    });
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

    act(() => {
      expect(result.current.validateAll()).toBe(true);
    });
  });

  it("follows a changing default name until the reader types one", () => {
    let defaultDisplayName: string | undefined;
    const { result, rerender } = renderHook(() => useCommentInput({ defaultDisplayName }), {
      wrapper: createWrapper(),
    });

    expect(result.current.displayName).toBe("");

    defaultDisplayName = "Remembered";
    rerender();
    expect(result.current.displayName).toBe("Remembered");

    act(() => result.current.setDisplayName("Typed"));
    defaultDisplayName = "Another";
    rerender();
    expect(result.current.displayName).toBe("Typed");

    // Clearing the field is the reader's choice too: it does not fall back.
    act(() => result.current.setDisplayName(""));
    expect(result.current.displayName).toBe("");
  });

  it("keeps edited input through rerenders and uses initial values on a fresh mount", () => {
    const options = { initialInput: "Original source", defaultDisplayName: "Original author" };
    const wrapper = createWrapper();
    const { result, rerender, unmount } = renderHook(() => useCommentInput(options), { wrapper });

    expect(result.current.input).toBe("Original source");
    expect(result.current.displayName).toBe("Original author");

    act(() => {
      result.current.setInput("Changed source");
      result.current.setDisplayName("Changed author");
    });

    rerender();
    expect(result.current.input).toBe("Changed source");
    expect(result.current.displayName).toBe("Changed author");

    unmount();

    const fresh = renderHook(() => useCommentInput(options), { wrapper });
    expect(fresh.result.current.input).toBe("Original source");
    expect(fresh.result.current.displayName).toBe("Original author");
  });

  it.each([
    { input: "x".repeat(100), name: "g".repeat(40), valid: true },
    { input: "x".repeat(101), name: "Guest", valid: false },
    { input: "Hello", name: "g".repeat(41), valid: false },
  ])(
    "validates configured content and guest-name limits: $input.length/$name.length",
    ({ input, name, valid }) => {
      const { result } = renderHook(
        () => useCommentInput({ initialInput: input, defaultDisplayName: name }),
        { wrapper: createWrapper() },
      );

      act(() => {
        expect(result.current.validateAll()).toBe(valid);
      });
    },
  );

  it("validates edit content without requiring a guest name", () => {
    const { result } = renderHook(() => useCommentInput({ initialInput: "Edited source" }), {
      wrapper: createWrapper(),
    });

    act(() => {
      expect(result.current.validateContent()).toBe(true);
    });
    expect(result.current.errorMsg).toBeNull();
  });

  it("requires sign-in when anonymous posting is disabled", () => {
    const { result } = renderHook(() => useCommentInput({ initialInput: "Hello" }), {
      wrapper: createWrapper(null, { allowAnonymous: false }),
    });

    act(() => {
      expect(result.current.validateAll()).toBe(false);
    });
    expect(result.current.errorMsg).toBe("You must sign in to post a comment");
  });
});
