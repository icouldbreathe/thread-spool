import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DefaultCommentContent } from "@/react/ui/comments/card/DefaultCommentContent";
import prose from "@/react/ui/comments/card/prose.module.css";
import { rootCommentEntity } from "../fixtures/comments";

describe("DefaultCommentContent", () => {
  it("keeps the line breaks of source-only content, without hiding the host's class", () => {
    const source = "First line\nSecond line\n\nNew paragraph";
    const { container } = render(
      <DefaultCommentContent
        className="host-prose"
        comment={{
          ...rootCommentEntity,
          body: { source: { value: source, mimeType: "text/plain" } },
        }}
      />,
    );

    expect(container.firstElementChild).toHaveClass("host-prose", prose.source!);
    expect(container.firstElementChild?.textContent).toBe(source);
  });

  it("leaves the space between a backend's HTML tags out of the text", () => {
    const { container } = render(
      <DefaultCommentContent
        comment={{
          ...rootCommentEntity,
          body: {
            ...rootCommentEntity.body,
            rendered: { value: "<p>One</p>\n<p>Two</p>", mimeType: "text/html" },
          },
        }}
      />,
    );

    expect(container.firstElementChild?.className).not.toContain(prose.source);
  });
});
