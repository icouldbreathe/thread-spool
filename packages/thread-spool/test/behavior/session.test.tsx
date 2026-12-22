import { act, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { alice, openDiscussion } from "./helpers/openDiscussion";

const signedIn = { account: alice };
const hello = { author: alice, ago: "5m", body: "Hello" } as const;

const count = (requests: readonly string[], operation: string) =>
  requests.filter((each) => each === operation).length;

/** Holds the requests made after `start`, until `release` or `fail`. */
function holdable(operation: string) {
  let holding = false;
  let settle: { resolve: () => void; reject: (error: Error) => void } | undefined;
  return {
    onRequest: (each: string) =>
      holding && each === operation
        ? new Promise<void>((resolve, reject) => (settle = { resolve, reject }))
        : undefined,
    start: () => (holding = true),
    release: () => act(async () => settle!.resolve()),
    fail: () => act(async () => settle!.reject(new Error("private detail"))),
  };
}

describe("signing in and out", () => {
  it.each(["Edit", "Delete"] as const)(
    "renewing a session leaves an open %s form usable",
    async (action) => {
      const kind = action === "Edit" ? "edit" : "delete";
      const viewer = holdable("getViewer");
      const { change, comment, form, requests } = await openDiscussion({
        comments: { hello },
        viewer: signedIn,
        onRequest: viewer.onRequest,
      });
      comment("Hello").press(action);
      if (kind === "edit") form("edit").write("Half an edit");

      viewer.start();
      const renewed = change({ viewer: signedIn });
      await waitFor(() => expect(count(requests, "getViewer")).toBe(2));
      expect(form(kind).shutReason()).toBeNull();
      expect(form(kind).canSend()).toBe(true);

      await viewer.release();
      await renewed;
      expect(form(kind).shutReason()).toBeNull();
      if (kind === "edit") expect(form("edit").text()).toBe("Half an edit");
    },
  );

  it("signing out shuts an open form before the new permissions arrive", async () => {
    const viewer = holdable("getViewer");
    const { change, comment, form } = await openDiscussion({
      comments: { hello },
      viewer: signedIn,
      onRequest: viewer.onRequest,
    });
    comment("Hello").press("Edit");

    viewer.start();
    const changed = change({ viewer: null });
    expect(form("edit").shutReason()).toBe("You’re signed out. Sign in to continue, or cancel.");
    await viewer.release();
    await changed;
  });
});
