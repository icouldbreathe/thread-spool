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

  it.each([30, 90])("expires a %i-day author window using browser-safe timer segments", (days) => {
    vi.useFakeTimers();
    const createdAt = Date.parse(rootCommentEntity.timestamps.createdAt);
    vi.setSystemTime(createdAt);
    const longPolicy = { ...policy, editWindowSeconds: days * 24 * 60 * 60 };
    const timeout = vi.spyOn(globalThis, "setTimeout");
    const { result } = renderHook(() => useCommentAffordances(rootCommentEntity, longPolicy));

    act(() => vi.advanceTimersByTime(days * 24 * 60 * 60 * 1000));
    expect(result.current).toEqual({ canEdit: true, canDelete: true });
    act(() => vi.advanceTimersByTime(1));
    expect(result.current).toEqual({ canEdit: false, canDelete: false });
    expect(timeout.mock.calls.length).toBeGreaterThan(1);
    for (const [, delay] of timeout.mock.calls) {
      expect(delay).toBeLessThanOrEqual(2_147_483_647);
    }
  });

  it("replaces a long-window timer when policy changes and clears it on unmount", () => {
    vi.useFakeTimers();
    const createdAt = Date.parse(rootCommentEntity.timestamps.createdAt);
    vi.setSystemTime(createdAt);
    const { result, rerender, unmount } = renderHook(
      ({ windowPolicy }) => useCommentAffordances(rootCommentEntity, windowPolicy),
      { initialProps: { windowPolicy: { ...policy, editWindowSeconds: 90 * 24 * 60 * 60 } } },
    );
    act(() => vi.advanceTimersByTime(2_147_483_647));
    expect(vi.getTimerCount()).toBe(1);
    const newWindow = 30 * 24 * 60 * 60;
    rerender({ windowPolicy: { ...policy, editWindowSeconds: newWindow } });
    expect(vi.getTimerCount()).toBe(1);
    act(() => vi.advanceTimersByTime(createdAt + newWindow * 1000 - Date.now() + 1));
    expect(result.current).toEqual({ canEdit: false, canDelete: false });
    expect(vi.getTimerCount()).toBe(0);

    rerender({ windowPolicy: { ...policy, editWindowSeconds: 90 * 24 * 60 * 60 } });
    expect(result.current.canEdit).toBe(true);
    expect(vi.getTimerCount()).toBe(1);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("expires owner actions when a timer wakes after its deadline", () => {
    vi.useFakeTimers();
    const createdAt = Date.parse(rootCommentEntity.timestamps.createdAt);
    const expiry = createdAt + policy.editWindowSeconds * 1000;
    vi.setSystemTime(expiry - 1000);
    const { result } = renderHook(() => useCommentAffordances(rootCommentEntity, policy));
    vi.setSystemTime(expiry + 5000);
    act(() => vi.advanceTimersByTime(1001));
    expect(result.current).toEqual({ canEdit: false, canDelete: false });
    expect(vi.getTimerCount()).toBe(0);
  });
});
