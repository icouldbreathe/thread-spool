import preview from "#.storybook/preview";
import { expect } from "storybook/test";
import { DefaultCommentContent } from "@/react/ui/comments/card/DefaultCommentContent";
import proseStyles from "@/react/ui/comments/card/prose.module.css";
import fullMarkdownHtml from "../../fixture/fullMarkdown.html?raw";
import fullMarkdownSource from "../../fixture/fullMarkdown.md?raw";
import { baseComment } from "../componentComment";
import { withThreadSpoolRoot } from "../withThreadSpoolRoot";

const meta = preview.meta({
  component: DefaultCommentContent,
  tags: ["autodocs"],
  args: {
    comment: baseComment,
    className: proseStyles.prose,
  },
  argTypes: {
    comment: { control: false },
    className: { control: false },
  },
  decorators: [withThreadSpoolRoot],
});

/**
 * Every CommonMark and GFM construct, as a renderer emits it: headings, emphasis,
 * strikethrough, links and autolinks, an image, quotes, nested, loose and task lists, code,
 * tables and rules. All of it takes the comment's scale; which elements a host renders is
 * the host's choice. The HTML is `fixture/fullMarkdown.md` rendered by markdown-it, with
 * the task items written as a GFM renderer emits them. A long link, a long code line and a
 * wide table fit the comment by wrapping or scrolling.
 */
export const FullMarkdown = meta.story({
  args: {
    comment: {
      ...baseComment,
      body: {
        source: { value: fullMarkdownSource, mimeType: "text/markdown" },
        rendered: { value: fullMarkdownHtml, mimeType: "text/html" },
      },
    },
  },
  play: async ({ canvas, canvasElement }) => {
    const prose = (await canvas.findByRole("heading", { level: 1, name: "Heading 1" }))
      .parentElement as HTMLElement;
    const proseSize = getComputedStyle(prose).fontSize;
    for (const heading of canvasElement.querySelectorAll("h1, h2, h3, h4, h5, h6")) {
      await expect(getComputedStyle(heading).fontSize).toBe(proseSize);
      await expect(getComputedStyle(heading).fontWeight).toBe("650");
    }

    // A list inside an item sits as close as the next item; a task item has no bullet.
    const nested = canvasElement.querySelector("li > ul") as HTMLElement;
    await expect(getComputedStyle(nested).marginTop).toBe(`${parseFloat(proseSize) * 0.15}px`);
    const task = canvasElement.querySelector("li > input[type=checkbox]")!.parentElement!;
    await expect(getComputedStyle(task).listStyleType).toBe("none");

    // The narrow table fits, the wide one scrolls, and nothing widens the comment.
    const [narrow, wide] = Array.from(canvasElement.querySelectorAll("table"));
    await expect(narrow.scrollWidth).toBeLessThanOrEqual(narrow.clientWidth);
    await expect(wide.scrollWidth).toBeGreaterThan(wide.clientWidth);
    await expect(prose.scrollWidth).toBeLessThanOrEqual(prose.clientWidth);
  },
});

/** Edge case: literal markup. */
export const SourceMarkdown = meta.story({
  name: "Source markdown",
  args: {
    comment: {
      ...baseComment,
      body: {
        source: {
          value:
            "# Markdown is not parsed here\n\n<strong>Markup stays literal</strong> and **markers** remain visible.",
          mimeType: "text/markdown",
        },
      },
    },
  },
});

/** Edge case: literal markup, and the writer's own line breaks. */
export const SourcePlainText = meta.story({
  name: "Source plain text",
  args: {
    comment: {
      ...baseComment,
      body: {
        source: {
          value:
            "Plain text with <angle brackets> and & symbols stays literal.\nA new line stays a new line.\n\nA blank line stays a gap.",
          mimeType: "text/plain",
        },
      },
    },
  },
});

/** Edge case: the host rendered the body to nothing, so a note stands in; the source stays hidden. */
export const EmptyRendered = meta.story({
  name: "Empty rendered",
  args: {
    comment: {
      ...baseComment,
      body: {
        source: { value: "<script>alert(1)</script>", mimeType: "text/markdown" },
        rendered: { value: "", mimeType: "text/html" },
      },
    },
  },
});
