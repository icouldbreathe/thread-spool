import MarkdownIt from "markdown-it";

// `html: false` is markdown-it's safe default: raw HTML in the source is escaped, and
// links to javascript:, vbscript:, file: and most data: addresses are left as plain text.
const md = new MarkdownIt({ html: false });

/**
 * Renders Markdown to HTML as a host would send it in `rendered`. Raw HTML is escaped and
 * unsafe link addresses are rejected, but this is a mock backend's renderer, not a
 * sanitizer to rely on for real user content.
 */
export function renderMarkdown(source: string): string {
  return md.render(source);
}
