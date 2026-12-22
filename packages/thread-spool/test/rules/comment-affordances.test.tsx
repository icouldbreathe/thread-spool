import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getCommentAffordances } from "@/core/policy";
import { useCommentAffordances } from "@/react/client/hooks/useCommentAffordances";
import { rootCommentEntity } from "../fixtures/comments";
import { makeViewer } from "../helpers/viewer";

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const authorId =
  rootCommentEntity.author.kind === "authenticated" ? rootCommentEntity.author.id : null;
const createdAt = Date.parse(rootCommentEntity.timestamps.createdAt);
const both = { canEdit: true, canDelete: true, canReply: true };
const neither = { canEdit: false, canDelete: false, canReply: true };

describe("comment affordances", () => {
  const viewer = makeViewer({ id: authorId, windowSeconds: 3600 });

  it("expires both own actions using the supplied time", () => {
    expect(
      getCommentAffordances(rootCommentEntity, viewer, new Date("2026-01-01T00:30:00Z")),
    ).toEqual(both);
    expect(
      getCommentAffordances(rootCommentEntity, viewer, new Date("2026-01-01T02:00:00Z")),
    ).toEqual(neither);
  });

  it("offers edit and delete on another person's comment only with the any permissions", () => {
    const other = (permissions = {}) => makeViewer({ id: "someone-else", permissions });
    expect(getCommentAffordances(rootCommentEntity, other())).toEqual(neither);

    expect(getCommentAffordances(rootCommentEntity, other({ canEditAny: true }))).toMatchObject({
      canEdit: true,
      canDelete: false,
    });

    expect(getCommentAffordances(rootCommentEntity, other({ canDeleteAny: true }))).toMatchObject({
      canEdit: false,
      canDelete: true,
    });
  });

  it("decides edit and delete separately for the author", () => {
    const own = makeViewer({
      id: authorId,
      permissions: { canEditOwn: false },
    });

    expect(getCommentAffordances(rootCommentEntity, own)).toMatchObject({
      canEdit: false,
      canDelete: true,
    });

    const noDelete = makeViewer({ id: authorId, permissions: { canDeleteOwn: false } });
    expect(getCommentAffordances(rootCommentEntity, noDelete)).toMatchObject({
      canEdit: true,
      canDelete: false,
    });
  });

  it("limits edit and delete by their own windows", () => {
    const limited = {
      ...makeViewer({ id: authorId }),
      limits: { editOwnWithinSeconds: 60, deleteOwnWithinSeconds: 3600 },
    };

    const at = (iso: string) => getCommentAffordances(rootCommentEntity, limited, new Date(iso));
    expect(at("2026-01-01T00:00:30Z")).toEqual(both);
    expect(at("2026-01-01T00:30:00Z")).toMatchObject({ canEdit: false, canDelete: true });
    expect(at("2026-01-01T02:00:00Z")).toMatchObject({ canEdit: false, canDelete: false });
  });

  it("treats a missing limit as no limit", () => {
    const unlimited = makeViewer({ id: authorId });
    expect(
      getCommentAffordances(rootCommentEntity, unlimited, new Date("2036-01-01T00:00:00Z")),
    ).toEqual(both);
  });

  it("ignores a limit whose own permission is off", () => {
    const off = {
      ...makeViewer({ id: authorId, permissions: { canEditOwn: false } }),
      limits: { editOwnWithinSeconds: 1_000_000_000 },
    };
    expect(getCommentAffordances(rootCommentEntity, off).canEdit).toBe(false);
  });

  it("does not match an anonymous viewer or a guest comment to an author", () => {
    expect(getCommentAffordances(rootCommentEntity, makeViewer())).toEqual(neither);
    const guestComment = { ...rootCommentEntity, author: { kind: "guest" as const } };
    expect(getCommentAffordances(guestComment, makeViewer({ id: authorId }))).toEqual(neither);
  });

  it("follows permissions.canReply and offers reply while there is no viewer", () => {
    expect(
      getCommentAffordances(rootCommentEntity, makeViewer({ permissions: { canReply: false } }))
        .canReply,
    ).toBe(false);

    expect(getCommentAffordances(rootCommentEntity, undefined)).toEqual({
      canEdit: false,
      canDelete: false,
      canReply: true,
    });
  });

  it("does not schedule own expiry for a viewer who may edit and delete any comment", () => {
    const timer = vi.spyOn(globalThis, "setTimeout");

    const { result } = renderHook(() =>
      useCommentAffordances(
        rootCommentEntity,
        makeViewer({ id: authorId, moderator: true, windowSeconds: 60 * 60 * 24 * 365 }),
      ),
    );

    expect(result.current).toEqual(both);
    expect(timer).not.toHaveBeenCalled();
  });

  it.each(["2026-01-01T00:30:00Z", "2026-01-01T01:00:00Z"])(
    "expires own actions without another render when mounted at %s",
    (now) => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(now));

      const { result } = renderHook(() => useCommentAffordances(rootCommentEntity, viewer));
      expect(result.current).toEqual(both);

      act(() => vi.advanceTimersByTime(Date.parse("2026-01-01T01:00:00Z") - Date.now()));
      expect(result.current.canEdit).toBe(true);

      act(() => vi.advanceTimersByTime(1));
      expect(result.current).toEqual(neither);
    },
  );

  it("expires edit and delete at their own deadlines", () => {
    vi.useFakeTimers();
    vi.setSystemTime(createdAt);

    const limited = {
      ...makeViewer({ id: authorId }),
      limits: { editOwnWithinSeconds: 60, deleteOwnWithinSeconds: 600 },
    };

    const { result } = renderHook(() => useCommentAffordances(rootCommentEntity, limited));
    expect(result.current).toEqual(both);

    act(() => vi.advanceTimersByTime(60_001));
    expect(result.current).toMatchObject({ canEdit: false, canDelete: true });

    act(() => vi.advanceTimersByTime(540_000));
    expect(result.current).toEqual(neither);
    expect(vi.getTimerCount()).toBe(0);
  });

  it.each([0, 3600])(
    "expires an own window of %i seconds if the deadline passes before the effect",
    (windowSeconds) => {
      vi.useFakeTimers();

      const expiry = createdAt + windowSeconds * 1000;
      vi.setSystemTime(expiry);
      vi.spyOn(Date, "now").mockReturnValue(expiry + 1);

      const { result } = renderHook(() =>
        useCommentAffordances(rootCommentEntity, makeViewer({ id: authorId, windowSeconds })),
      );
      vi.setSystemTime(expiry + 1);
      act(() => vi.advanceTimersByTime(0));
      expect(result.current).toEqual(neither);
    },
  );

  it.each([30, 90])("expires a %i-day author window using browser-safe timer segments", (days) => {
    vi.useFakeTimers();
    vi.setSystemTime(createdAt);

    const longViewer = makeViewer({ id: authorId, windowSeconds: days * 24 * 60 * 60 });
    const timeout = vi.spyOn(globalThis, "setTimeout");
    const { result } = renderHook(() => useCommentAffordances(rootCommentEntity, longViewer));

    act(() => vi.advanceTimersByTime(days * 24 * 60 * 60 * 1000));
    expect(result.current).toEqual(both);

    act(() => vi.advanceTimersByTime(1));
    expect(result.current).toEqual(neither);
    expect(timeout.mock.calls.length).toBeGreaterThan(1);

    for (const [, delay] of timeout.mock.calls) {
      expect(delay).toBeLessThanOrEqual(2_147_483_647);
    }
  });

  it("replaces a long-window timer when the viewer changes and clears it on unmount", () => {
    vi.useFakeTimers();
    vi.setSystemTime(createdAt);
    const withWindow = (seconds: number) => makeViewer({ id: authorId, windowSeconds: seconds });

    const { result, rerender, unmount } = renderHook(
      ({ windowViewer }) => useCommentAffordances(rootCommentEntity, windowViewer),
      { initialProps: { windowViewer: withWindow(90 * 24 * 60 * 60) } },
    );

    act(() => vi.advanceTimersByTime(2_147_483_647));
    expect(vi.getTimerCount()).toBe(1);

    const newWindow = 30 * 24 * 60 * 60;
    rerender({ windowViewer: withWindow(newWindow) });
    expect(vi.getTimerCount()).toBe(1);

    act(() => vi.advanceTimersByTime(createdAt + newWindow * 1000 - Date.now() + 1));
    expect(result.current).toEqual(neither);
    expect(vi.getTimerCount()).toBe(0);

    rerender({ windowViewer: withWindow(90 * 24 * 60 * 60) });
    expect(result.current.canEdit).toBe(true);
    expect(vi.getTimerCount()).toBe(1);

    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("expires own actions when a timer wakes after its deadline", () => {
    vi.useFakeTimers();

    const expiry = createdAt + 3600 * 1000;
    vi.setSystemTime(expiry - 1000);

    const { result } = renderHook(() => useCommentAffordances(rootCommentEntity, viewer));
    vi.setSystemTime(expiry + 5000);
    act(() => vi.advanceTimersByTime(1001));
    expect(result.current).toEqual(neither);
    expect(vi.getTimerCount()).toBe(0);
  });
});
