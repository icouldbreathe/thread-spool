import { describe, expect, it } from "vitest";
import type { Comment } from "@/core/models/comment";
import {
  addPostedReply,
  noPostedReplies,
  removePostedReply,
  updatePostedReply,
} from "@/react/ui/discussion/postedReplies";

const body = (value: string) => ({ source: { value, mimeType: "text/plain" } });

function stored(id: string, parentId: string | null, text: string): Comment {
  return {
    id,
    parentId,
    author: { kind: "guest", displayName: "Someone" },
    body: body(text),
    timestamps: { createdAt: "2026-01-01T00:00:00Z" },
  };
}

describe("keeping posted replies", () => {
  const first = stored("a", "p", "A");
  const second = stored("b", "p", "B");

  it("keeps a reply once, under its parent", () => {
    const posted = addPostedReply(addPostedReply(noPostedReplies, "p", first), "p", first);
    expect(posted.get("p")).toHaveLength(1);
    expect(addPostedReply(posted, "p", second).get("p")).toHaveLength(2);
  });

  it("replaces an edited reply in its place, and ignores a comment it does not hold", () => {
    const posted = addPostedReply(addPostedReply(noPostedReplies, "p", first), "p", second);
    const edited = { ...first, body: body("Edited") };
    const next = updatePostedReply(posted, edited);
    const [one] = next.get("p")!;

    expect(one.kind === "comment" && one.view.comment.body.source.value).toBe("Edited");
    expect(updatePostedReply(posted, stored("z", "p", "Z"))).toBe(posted);
  });

  it("forgets a deleted reply and the replies kept under it", () => {
    const under = stored("c", "a", "C");
    const posted = addPostedReply(
      addPostedReply(addPostedReply(noPostedReplies, "p", first), "p", second),
      "a",
      under,
    );

    const next = removePostedReply(posted, "a");
    expect(next.get("p")).toHaveLength(1);
    expect(next.has("a")).toBe(false);
    expect(removePostedReply(next, "missing")).toBe(next);
  });
});
