import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getCommentAffordances } from "@/core/policy";
import { useCommentAffordances } from "@/react/client/hooks/useCommentAffordances";
import { rootCommentEntity } from "./fixtures/comments";

afterEach(() => vi.restoreAllMocks());

describe("comment affordances", () => {
  const policy = {
    identity: rootCommentEntity.author.type === "authenticated" ? rootCommentEntity.author.identity : null,
    canModerate: false,
    editWindowSeconds: 3600,
  };

  it("expires both owner actions using the supplied time", () => {
    expect(getCommentAffordances(rootCommentEntity, policy, new Date("2026-01-01T00:30:00Z")))
      .toEqual({ canEdit: true, canDelete: true });
    expect(getCommentAffordances(rootCommentEntity, policy, new Date("2026-01-01T02:00:00Z")))
      .toEqual({ canEdit: false, canDelete: false });
  });

  it("does not schedule owner expiry for a moderator", () => {
    const timer = vi.spyOn(globalThis, "setTimeout");
    const { result } = renderHook(() => useCommentAffordances(rootCommentEntity, {
      ...policy,
      identity: null,
      canModerate: true,
      editWindowSeconds: 60 * 60 * 24 * 365,
    }));

    expect(result.current).toEqual({ canEdit: true, canDelete: true });
    expect(timer).not.toHaveBeenCalled();
  });
});
