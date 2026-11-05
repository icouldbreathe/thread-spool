import type { Meta, StoryObj } from "@storybook/react-vite";
import { DefaultCommentContent } from "../../../../packages/thread-spool/src/react/ui/comments/card/DefaultCommentContent";
import proseStyles from "../../../../packages/thread-spool/src/react/ui/comments/card/prose.module.css";
import { baseComment } from "./componentComment";
import { withThreadSpoolRoot } from "./withThreadSpoolRoot";

const longUrl = `https://example.com/${"a-long-unbroken-path-".repeat(12)}`;

const renderedMarkdown = `<p>Rendered <strong>bold text</strong>, <em>italic text</em>, <code>inline code</code> and an <a href="https://example.com">underlined link</a>.</p>
<ul><li>First unordered item</li><li>Second item with <strong>emphasis</strong></li></ul>
<ol><li>First ordered item</li><li>Second ordered item</li></ol>
<blockquote><p>A quoted paragraph keeps its own visual hierarchy.</p></blockquote>
<pre><code>function greet(name) {
  return \`Hello, \${name}\`;
}

const longLine = "${"code-scrolls-within-the-comment-".repeat(10)}";</code></pre>
<p><a href="${longUrl}">${longUrl}</a></p>`;

const meta = {
  title: "Components/Comments/DefaultCommentContent",
  component: DefaultCommentContent,
  args: {
    comment: baseComment,
    className: proseStyles.prose,
  },
  argTypes: {
    comment: { control: false },
    className: { control: false },
  },
  decorators: [withThreadSpoolRoot],
} satisfies Meta<typeof DefaultCommentContent>;

export default meta;
type Story = StoryObj<typeof meta>;

export const RenderedHtml: Story = {
  args: {
    comment: {
      ...baseComment,
      body: {
        source: { value: "A comment supplied by the adapter.", mimeType: "text/markdown" },
        rendered: {
          value: renderedMarkdown,
          mimeType: "text/html",
        },
      },
    },
  },
  parameters: {
    docs: {
      description: {
        story:
          "Backend-rendered HTML covers the supported prose: bold, italics, inline code, links, unordered and ordered lists, blockquotes and fenced code blocks.",
      },
    },
  },
};

export const SourceMarkdown: Story = {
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
};

export const SourcePlainText: Story = {
  args: {
    comment: {
      ...baseComment,
      body: {
        source: {
          value: "Plain text with <angle brackets> and & symbols stays literal.",
          mimeType: "text/plain",
        },
      },
    },
  },
};

// No empty-rendered story: an explicit empty rendered value intentionally shows
// nothing instead of falling back to the source. The library test covers it.
