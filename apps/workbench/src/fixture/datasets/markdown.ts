/**
 * A small Markdown renderer for the hand-written datasets: what a host would send as
 * `rendered`. It covers paragraphs, emphasis, inline code, links, fenced code, quotes and
 * nested lists, and escapes everything else, so the output is simple, safe HTML.
 */
const escapeHtml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const listItem = /^(\s*)([-*]|\d+\.)\s+(.*)$/;

function inline(text: string): string {
  // Code spans first, so their contents are not read as emphasis or links.
  return text
    .split(/(`[^`]+`)/)
    .map((part, index) =>
      index % 2
        ? `<code>${escapeHtml(part.slice(1, -1))}</code>`
        : escapeHtml(part)
            .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2">$1</a>')
            .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
            .replace(/\*([^*]+)\*/g, "<em>$1</em>"),
    )
    .join("");
}

function list(lines: string[]): string {
  const base = listItem.exec(lines[0])![1].length;
  const items: { text: string; children: string[] }[] = [];
  for (const line of lines) {
    const match = listItem.exec(line)!;
    if (match[1].length <= base) items.push({ text: match[3], children: [] });
    else items.at(-1)!.children.push(line);
  }
  const tag = /^\s*\d+\./.test(lines[0]) ? "ol" : "ul";
  const body = items
    .map(({ text, children }) => `<li>${inline(text)}${children.length ? list(children) : ""}</li>`)
    .join("");
  return `<${tag}>${body}</${tag}>`;
}

function block(lines: string[]): string {
  if (lines[0].startsWith(">"))
    return `<blockquote>${renderMarkdown(lines.map((line) => line.replace(/^>\s?/, "")).join("\n"))}</blockquote>`;
  if (listItem.test(lines[0])) return list(lines);
  return `<p>${lines.map((line) => inline(line.trim())).join("\n")}</p>`;
}

export function renderMarkdown(source: string): string {
  const lines = source.split("\n");
  const html: string[] = [];
  let chunk: string[] = [];
  const flush = () => {
    if (chunk.length) html.push(block(chunk));
    chunk = [];
  };
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].startsWith("```")) {
      flush();
      const code: string[] = [];
      while (++i < lines.length && !lines[i].startsWith("```")) code.push(lines[i]);
      html.push(`<pre><code>${escapeHtml(code.join("\n"))}</code></pre>`);
    } else if (!lines[i].trim()) flush();
    else chunk.push(lines[i]);
  }
  flush();
  return html.join("");
}
