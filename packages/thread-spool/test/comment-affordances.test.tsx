import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getCommentAffordances } from "@/core/policy";
import { useCommentAffordances } from "@/react/client/hooks/useCommentAffordances";
import { rootCommentEntity } from "./fixtures/comments";

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("comment affordances", () => {
  const policy = {
    identity:
      rootCommentEntity.author.type === "authenticated" ? rootCommentEntity.author.identity : null,
    canModerate: false,
    editWindowSeconds: 3600,
  };

  it("expires both owner actions using the supplied time", () => {
    expect(
      getCommentAffordances(rootCommentEntity, policy, new Date("2026-01-01T00:30:00Z")),
    ).toEqual({ canEdit: true, canDelete: true });
    expect(
      getCommentAffordances(rootCommentEntity, policy, new Date("2026-01-01T02:00:00Z")),
    ).toEqual({ canEdit: false, canDelete: false });
  });

  it("does not schedule owner expiry for a moderator", () => {
    const timer = vi.spyOn(globalThis, "setTimeout");
    const { result } = renderHook(() =>
      useCommentAffordances(rootCommentEntity, {
        ...policy,
        identity: null,
        canModerate: true,
        editWindowSeconds: 60 * 60 * 24 * 365,
      }),
    );

    expect(result.current).toEqual({ canEdit: true, canDelete: true });
    expect(timer).not.toHaveBeenCalled();
  });

  it.each(["2026-01-01T00:30:00Z", "2026-01-01T01:00:00Z"])(
    "expires owner actions without another render when mounted at %s",
    (now) => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(now));
      const { result } = renderHook(() => useCommentAffordances(rootCommentEntity, policy));
      expect(result.current).toEqual({ canEdit: true, canDelete: true });

      act(() => vi.advanceTimersByTime(Date.parse("2026-01-01T01:00:00Z") - Date.now()));
      expect(result.current.canEdit).toBe(true);
      act(() => vi.advanceTimersByTime(1));
      expect(result.current).toEqual({ canEdit: false, canDelete: false });
    },
  );

  it.each([0, 3600])(
    "expires an owner window of %i seconds if the deadline passes before the effect",
    (editWindowSeconds) => {
      vi.useFakeTimers();
      const expiry = Date.parse(rootCommentEntity.timestamps.createdAt) + editWindowSeconds * 1000;
      vi.setSystemTime(expiry);
      vi.spyOn(Date, "now").mockReturnValue(expiry + 1);
      const { result } = renderHook(() =>
        useCommentAffordances(rootCommentEntity, { ...policy, editWindowSeconds }),
      );
      vi.setSystemTime(expiry + 1);
      act(() => vi.advanceTimersByTime(0));
      expect(result.current).toEqual({ canEdit: false, canDelete: false });
    },
  );
});
