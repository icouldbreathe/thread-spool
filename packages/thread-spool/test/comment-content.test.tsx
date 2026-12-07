import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DefaultCommentContent } from "@/react/ui/comments/card/DefaultCommentContent";
import prose from "@/react/ui/comments/card/prose.module.css";
import { rootCommentEntity } from "./fixtures/comments";

describe("DefaultCommentContent", () => {
  it.each(["text/plain", "text/markdown"])(
    "renders source-only %s content literally",
    (mimeType) => {
      const source = '<img src=x onerror="alert(1)"><strong>Source</strong> & text';
      const { container } = render(
        <DefaultCommentContent
          className="host-prose"
          comment={{
            ...rootCommentEntity,
            body: { source: { value: source, mimeType } },
          }}
        />,
      );

      expect(container.firstElementChild).toHaveClass("host-prose");
      expect(container.firstElementChild?.textContent).toBe(source);
      expect(container.querySelector("img, strong")).toBeNull();
    },
  );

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

  it("renders backend-provided HTML instead of the editable source", () => {
    const { container } = render(
      <DefaultCommentContent
        comment={{
          ...rootCommentEntity,
          body: {
            source: { value: "Editable source", mimeType: "text/markdown" },
            rendered: { value: "<p>Rendered <strong>content</strong></p>", mimeType: "text/html" },
          },
        }}
      />,
    );

    expect(container.querySelector("p strong")).toHaveTextContent("content");
    expect(container).not.toHaveTextContent("Editable source");
    // The space between a backend's HTML tags is not content.
    expect(container.firstElementChild?.className).not.toContain(prose.source);
  });

  it.each(["", "  \n "])(
    "notes a rendered representation that is empty (%j) and leaves the source unshown",
    (value) => {
      const { container } = render(
        <DefaultCommentContent
          comment={{
            ...rootCommentEntity,
            body: { ...rootCommentEntity.body, rendered: { value, mimeType: "text/html" } },
          }}
        />,
      );

      expect(container).toHaveTextContent("This comment has no visible content.");
      expect(container).not.toHaveTextContent(rootCommentEntity.body.source.value);
    },
  );
});
