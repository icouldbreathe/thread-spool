// @vitest-environment node
import { makeViewer } from "./helpers/viewer";
import { expect, it } from "vitest";
import {
  commentCreateDraftSchema,
  commentUpdateDraftSchema,
  getCommentAffordances,
} from "@/schema";

const body = { source: { value: "Text", mimeType: "text/plain" } };

it("decodes the drafts a server receives, dropping fields a client has no say in", () => {
  const draft = { parentId: null, author: { type: "authenticated" }, body };
  expect(
    commentCreateDraftSchema.parse({
      ...draft,
      author: { type: "authenticated", id: "someone-else" },
      createdAt: "2000-01-01T00:00:00Z",
    }),
  ).toEqual(draft);
  expect(commentUpdateDraftSchema.parse({ body, parentId: "moved" })).toEqual({ body });
  expect(commentCreateDraftSchema.safeParse({ ...draft, parentId: undefined }).success).toBe(false);
  expect(
    commentUpdateDraftSchema.safeParse({ body: { source: { value: "", mimeType: "text/plain" } } })
      .success,
  ).toBe(false);
});

it("applies the edit rule to the author's id and the creation time alone", () => {
  const comment = {
    author: { type: "authenticated" as const, id: "ada" },
    timestamps: { createdAt: "2026-01-01T00:00:00Z" },
  };
  const viewer = makeViewer({ id: "ada", windowSeconds: 60 });
  const at = (time: string) => getCommentAffordances(comment, viewer, new Date(time));

  expect(at("2026-01-01T00:01:00Z")).toEqual({ canEdit: true, canDelete: true, canReply: true });
  expect(at("2026-01-01T00:01:01Z")).toEqual({ canEdit: false, canDelete: false, canReply: true });
});
