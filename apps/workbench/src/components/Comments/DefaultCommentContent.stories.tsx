import preview from "#.storybook/preview";
import { DefaultCommentContent } from "@/react/ui/comments/card/DefaultCommentContent";
import proseStyles from "@/react/ui/comments/card/prose.module.css";
import { longUrl } from "../../fixture/data";
import { baseComment } from "../componentComment";
import { withThreadSpoolRoot } from "../withThreadSpoolRoot";

const renderedMarkdown = `<p>Rendered <strong>bold text</strong>, <em>italic text</em>, <code>inline code</code> and an <a href="https://example.com">underlined link</a>.</p>
<ul><li>First unordered item</li><li>Second item with <strong>emphasis</strong></li></ul>
<ol><li>First ordered item</li><li>Second ordered item</li></ol>
<blockquote><p>A quoted paragraph keeps its own visual hierarchy.</p></blockquote>
<pre><code>function greet(name) {
  return \`Hello, \${name}\`;
}

const longLine = "${"code-scrolls-within-the-comment-".repeat(10)}";</code></pre>
<p><a href="${longUrl}">${longUrl}</a></p>`;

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
 * Backend-rendered HTML covers the supported prose: bold, italics, inline code, links,
 * unordered and ordered lists, blockquotes and fenced code blocks. It ends with a long
 * code line and a long URL, which scroll or wrap inside the comment.
 */
export const RenderedHtml = meta.story({
  name: "Rendered HTML",
  args: {
    comment: {
      ...baseComment,
      body: {
        source: baseComment.body.source,
        rendered: {
          value: renderedMarkdown,
          mimeType: "text/html",
        },
      },
    },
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
