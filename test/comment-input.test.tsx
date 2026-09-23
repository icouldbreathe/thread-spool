import { act, renderHook } from "@testing-library/react";
import type { User } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import { ThreadSpoolProvider } from "@/react/client/context/ThreadSpoolContext";
import { useCommentInput } from "@/react/client/hooks/useCommentInput";
import { setMockUser } from "./support/authStore";

function wrapper({ children }: { children: React.ReactNode }) {
  return (
    <ThreadSpoolProvider
      config={{
        allowAnonymous: true,
        maxCommentLength: 100,
        maxDisplayNameLength: 40,
      }}
    >
      {children}
    </ThreadSpoolProvider>
  );
}

describe("useCommentInput", () => {
  it("requires a guest name and email before accepting a comment", () => {
    const { result } = renderHook(() => useCommentInput(), { wrapper });

    act(() => {
      result.current.setInput("Hello");
      result.current.setDisplayName("Guest");
      result.current.setEmail("guest@example.com");
    });

    expect(result.current.validateAll()).toBe(true);
  });

  it("reports an expected validation error for incomplete guest details", () => {
    const { result } = renderHook(() => useCommentInput(), { wrapper });

    act(() => {
      result.current.setInput("Hello");
      result.current.setDisplayName("Guest");
    });

    act(() => {
      expect(result.current.validateAll()).toBe(false);
    });
    expect(result.current.errorMsg).toBe("Email cannot be empty");
  });

  it("does not require guest contact details for an authenticated user", () => {
    act(() => {
      setMockUser({
        id: "user-1",
        app_metadata: {},
        user_metadata: { user_name: "signed-in" },
        aud: "authenticated",
        created_at: "2026-01-01T00:00:00.000Z",
      } as User);
    });

    const { result } = renderHook(() => useCommentInput(), { wrapper });
    act(() => {
      result.current.setInput("Hello");
    });

    expect(result.current.validateAll()).toBe(true);
  });
});
