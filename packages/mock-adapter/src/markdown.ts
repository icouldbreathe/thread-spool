import MarkdownIt from "markdown-it";

// `html: false` escapes raw HTML in the source. Links to javascript:, vbscript:, file: and most
// data: addresses stay plain text.
const md = new MarkdownIt({ html: false, linkify: true });

/**
 * Renders Markdown as a host would send it in `rendered`. For a mock backend only: do not rely on
 * it to sanitize real user content.
 */
export function renderMarkdown(source: string): string {
  return md.render(source);
}
