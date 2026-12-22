import { act } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { alice, bob, openDiscussion } from "./helpers/openDiscussion";

const fromAlice = { author: alice, ago: "5m", body: "From Alice" } as const;
const fromBob = { author: bob, ago: "5m", body: "From Bob" } as const;
const signedIn = { account: alice };
const moderator = { account: alice, moderator: true };
const guestsAllowed = { allowAnonymous: true };

afterEach(() => vi.useRealTimers());

describe("Edit and Delete", () => {
  it.each([
    [{}, ["Reply", "Edit", "Delete"]],
    [{ canEditOwn: false }, ["Reply", "Delete"]],
    [{ canDeleteOwn: false }, ["Reply", "Edit"]],
  ])("on your own comment, follow their own permissions: %j", async (permissions, actions) => {
    const { comment } = await openDiscussion({
      comments: { fromAlice },
      viewer: signedIn,
      permissions,
    });

    expect(comment("From Alice").actions()).toEqual(actions);
  });

  it.each([
    [{}, ["Reply"]],
    [{ canEditAny: true }, ["Reply", "Edit"]],
    [{ canDeleteAny: true }, ["Reply", "Delete"]],
  ])("on someone else's comment, need permission for any: %j", async (permissions, actions) => {
    const { comment } = await openDiscussion({
      comments: { fromBob },
      viewer: signedIn,
      permissions,
    });

    expect(comment("From Bob").actions()).toEqual(actions);
  });

  it.each([
    ["a guest", null],
    ["someone with the same name", signedIn],
  ])("do not give a guest's comment to %s", async (_who, viewer) => {
    const { comment } = await openDiscussion({
      comments: {
        fromGuest: {
          author: { kind: "guest", displayName: "Alice" },
          ago: "5m",
          body: "From a guest",
        },
      },
      viewer,
      permissions: { canEditOwn: true, canDeleteOwn: true },
      config: guestsAllowed,
    });

    expect(comment("From a guest").actions()).toEqual(["Reply"]);
  });

  it("are gone from your own comment past the time limit, but not for a moderator", async () => {
    const comments = { old: { ...fromAlice, ago: "2h" } } as const;
    const { comment, change } = await openDiscussion({ comments, viewer: signedIn });
    expect(comment("From Alice").actions()).toEqual(["Reply"]);

    await change({ viewer: moderator });
    expect(comment("From Alice").actions()).toEqual(["Reply", "Edit", "Delete"]);
  });

  it("disappear when the time limit runs out, without a reload", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { comment } = await openDiscussion({
      comments: { fromAlice: { ...fromAlice, ago: "59m" } },
      viewer: signedIn,
    });
    expect(comment("From Alice").actions()).toEqual(["Reply", "Edit", "Delete"]);

    act(() => vi.advanceTimersByTime(2 * 60_000));
    expect(comment("From Alice").actions()).toEqual(["Reply"]);
  });

  it.each([
    ["Edit", "edit"],
    ["Delete", "delete"],
  ] as const)("shut an open %s form when the time limit runs out", async (action, kind) => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { comment, form, isOpen } = await openDiscussion({
      comments: { fromAlice: { ...fromAlice, ago: "59m" } },
      viewer: signedIn,
    });
    const card = comment("From Alice");
    card.press(action);
    expect(form(kind).shutReason()).toBeNull();

    act(() => vi.advanceTimersByTime(2 * 60_000));
    expect(form(kind).shutReason()).toBe(
      "You can no longer change this comment. Cancel to close the form.",
    );

    form(kind).cancel();
    expect(isOpen(kind)).toBe(false);
    expect(card.actions()).toEqual(["Reply"]);
  });

  it("shut an open form and keep its text when the reader signs out", async () => {
    const { comment, form, change } = await openDiscussion({
      comments: { fromAlice },
      viewer: signedIn,
    });
    comment("From Alice").press("Edit");
    form("edit").write("Half edited");

    await change({ viewer: null });

    expect(form("edit").shutReason()).toBe("You’re signed out. Sign in to continue, or cancel.");
    expect(form("edit").text()).toBe("Half edited");
  });

  it.each([
    ["Edit", "edit"],
    ["Delete", "delete"],
  ] as const)("send nothing from a shut %s form", async (action, kind) => {
    const { comment, form, change, requests } = await openDiscussion({
      comments: { fromAlice },
      viewer: signedIn,
    });
    comment("From Alice").press(action);
    if (kind === "edit") form("edit").write("Half edited");
    await change({ viewer: null });
    const before = [...requests];

    await form(kind).submit();
    expect(requests).toEqual(before);
    expect(form(kind).canSend()).toBe(false);
  });

  it("are not offered on a deleted comment, even to a moderator", async () => {
    const { comment } = await openDiscussion({
      comments: { gone: { deleted: true, ago: "5m", replies: [fromBob] } },
      viewer: moderator,
    });

    expect(comment("From Bob").actions()).toEqual(["Reply", "Edit", "Delete"]);
    expect(comment("Deleted comment").actions()).toEqual([]);
  });
});

describe("commenting and replying", () => {
  it("need separate permissions", async () => {
    const { comment, form, change } = await openDiscussion({
      comments: { fromBob },
      viewer: signedIn,
      permissions: { canComment: false },
    });
    expect(form("comment").shutReason()).toBe("You can’t comment in this discussion");
    expect(comment("From Bob").actions()).toEqual(["Reply"]);

    await change({ permissions: { canReply: false } });
    expect(form("comment").shutReason()).toBeNull();
    expect(comment("From Bob").actions()).toEqual([]);
  });

  it("are shut to a guest where guests are not allowed", async () => {
    const { comment, form } = await openDiscussion({ comments: { fromBob } });

    expect(form("comment").shutReason()).toBe("Sign in to post");
    expect(comment("From Bob").actions()).toEqual([]);
  });

  it("are open to a guest where guests are allowed", async () => {
    const { comment, form } = await openDiscussion({
      comments: { fromBob },
      config: guestsAllowed,
    });

    expect(form("comment").shutReason()).toBeNull();
    expect(comment("From Bob").actions()).toEqual(["Reply"]);
  });

  it("stop while the discussion is locked, and Edit and Delete do not", async () => {
    const { comment, form, change } = await openDiscussion({
      comments: { fromAlice },
      viewer: signedIn,
      locked: true,
    });
    expect(form("comment").shutReason()).toBe("This discussion is locked");
    expect(comment("From Alice").actions()).toEqual(["Edit", "Delete"]);

    await change({ locked: false });
    expect(form("comment").shutReason()).toBeNull();
    expect(comment("From Alice").actions()).toEqual(["Reply", "Edit", "Delete"]);
  });

  it("offer no Reply at the maximum depth", async () => {
    const { comment } = await openDiscussion({
      comments: { fromAlice: { ...fromAlice, replies: [fromBob] } },
      config: { ...guestsAllowed, maxReplyDepth: 1 },
    });

    expect(comment("From Alice").actions()).toEqual(["Reply"]);
    expect(comment("From Bob").actions()).toEqual([]);
  });

  it.each([
    ["the discussion locks", { locked: true }, "This discussion is locked"],
    [
      "the permission goes",
      { permissions: { canReply: false } },
      "You can’t reply in this discussion",
    ],
  ])("shut an open reply form and keep its text when %s", async (_when, next, reason) => {
    const { comment, form, isOpen, change } = await openDiscussion({
      comments: { fromBob },
      viewer: signedIn,
    });
    comment("From Bob").press("Reply");
    form("reply").write("Half written");
    expect(form("reply").shutReason()).toBeNull();

    await change(next);
    expect(form("reply").shutReason()).toBe(reason);
    expect(form("reply").text()).toBe("Half written");

    form("reply").cancel();
    expect(isOpen("reply")).toBe(false);
  });

  it.each(["comment", "reply"] as const)("send nothing from a shut %s form", async (kind) => {
    const { comment, form, change, requests } = await openDiscussion({
      comments: { fromBob },
      viewer: signedIn,
    });
    if (kind === "reply") comment("From Bob").press("Reply");
    form(kind).write("Ready to send");

    await change({ locked: true });
    await form(kind).submit();
    expect(requests).not.toContain("create");

    // The same text goes once the form opens, so only the lock held it back.
    await change({ locked: false });
    await form(kind).submit();
    expect(requests).toContain("create");
  });

  it("give the lock as the reason first, then signing in, then the permission", async () => {
    const { form, change } = await openDiscussion({
      comments: { fromBob },
      permissions: { canComment: false },
      locked: true,
    });
    expect(form("comment").shutReason()).toBe("This discussion is locked");

    await change({ locked: false });
    expect(form("comment").shutReason()).toBe("Sign in to post");

    await change({ viewer: signedIn });
    expect(form("comment").shutReason()).toBe("You can’t comment in this discussion");
  });
});

describe("before the viewer's permissions are known", () => {
  it("offers commenting and Reply, but not Edit or Delete, while they load", async () => {
    let answer!: () => void;
    const held = new Promise<void>((resolve) => (answer = resolve));

    const { comment, form } = await openDiscussion({
      comments: { fromAlice },
      viewer: signedIn,
      onRequest: (operation) => (operation === "getViewer" ? held : undefined),
      waitForViewer: false,
    });
    expect(form("comment").shutReason()).toBeNull();
    expect(comment("From Alice").actions()).toEqual(["Reply"]);

    answer();
    await vi.waitFor(() =>
      expect(comment("From Alice").actions()).toEqual(["Reply", "Edit", "Delete"]),
    );
  });

  it("offers the same when they fail to load", async () => {
    const report = vi.spyOn(console, "error").mockImplementation(() => {});

    const { comment, form } = await openDiscussion({
      comments: { fromAlice },
      viewer: signedIn,
      onRequest: (operation) => {
        if (operation === "getViewer") throw new Error("down");
      },
    });

    expect(report).toHaveBeenCalledWith("Failed to load viewer:", expect.any(Error));
    expect(form("comment").shutReason()).toBeNull();
    expect(comment("From Alice").actions()).toEqual(["Reply"]);
  });
});
