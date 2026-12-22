import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { alice, openDiscussion } from "./helpers/openDiscussion";

const fromAlice = { author: alice, ago: "5m", body: "From Alice" } as const;
const signedIn = { account: alice };

type Discussion = Awaited<ReturnType<typeof openDiscussion>>;

/** What another reader does to the comment From Alice. It shows here at the next refresh. */
const elsewhere = ({ adapter }: Discussion) => {
  const target = { discussionId: "discussion", commentId: "comment-fromAlice" };
  return {
    edit: (value: string) =>
      adapter.update({ ...target, draft: { body: { source: { value, mimeType: "text/plain" } } } }),
  };
};

/** Posting a comment refreshes the discussion. */
async function refresh({ form }: Discussion) {
  form("comment").write("Something else");
  await form("comment").submit();
  await screen.findByText("Something else");
}

describe("writing an edit", () => {
  it("an untouched edit stays unchanged when someone else edits the comment", async () => {
    const discussion = await openDiscussion({ comments: { fromAlice }, viewer: signedIn });
    const { comment, form, isOpen } = discussion;
    comment("From Alice").press("Edit");
    await elsewhere(discussion).edit("Their text");
    await refresh(discussion);
    expect(screen.getByText(/^Edited/)).toBeVisible();

    expect(form("edit").text()).toBe("From Alice");
    expect(form("edit").canSend()).toBe(false);
    form("edit").pressEscape();
    expect(isOpen("edit")).toBe(false);
    expect(screen.getByText("Their text")).toBeVisible();
  });
});
