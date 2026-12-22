import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CommentsLoading from "@/react/ui/comments/CommentsLoading";
import card from "@/react/ui/comments/card/card.module.css";
import prose from "@/react/ui/comments/card/prose.module.css";

describe("comments loading", () => {
  it("builds each row from the card's own parts, with nothing to act on", () => {
    render(<CommentsLoading count={3} />);

    const status = screen.getByRole("status");
    for (const row of status.querySelectorAll("li")) {
      const parts = [
        `.${card.card} > .${card.header} > .${card.avatarSlot}`,
        `.${card.header} > .${card.identity} > .${card.author}`,
        `.${card.identity} > .${card.byline}`,
        `.${card.card} > .${card.content} > .${prose.prose}`,
        `.${card.content} > .${card.meta} > .${card.when}`,
        `.${card.meta} > .${card.actions} > .${card.action}`,
      ];

      for (const part of parts) expect(row.querySelector(part), part).not.toBeNull();
    }

    // It borrows the card's looks without posing as a comment.
    expect(
      status.querySelector("a, button, [role='article'], [class*='thread-spool-']"),
    ).toBeNull();
  });
});
