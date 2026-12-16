import assert from "node:assert/strict";
import { test } from "node:test";
import { renderMarkdown } from "@thread-spool/mock-adapter";

test("raw HTML is escaped", () => {
  const html = renderMarkdown("A <script>alert(1)</script> **bold**");
  assert.equal(html.includes("<script"), false);
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /<strong>bold<\/strong>/);
});

test("a javascript: link is not a link", () => {
  const html = renderMarkdown("[x](javascript:alert(1))");
  assert.equal(html.includes("<a"), false);
  assert.equal(html.includes("href"), false);
});

test("a picture renders as an image", () => {
  const html = renderMarkdown("![a](/birds/robin.svg)");
  assert.match(html, /<img src="\/birds\/robin\.svg" alt="a">/);
});

test("nested lists nest", () => {
  const html = renderMarkdown("- one\n  - two\n- three");
  assert.match(html, /<li>one\s*<ul>\s*<li>two<\/li>\s*<\/ul>\s*<\/li>/);
});

test("bare URLs and email addresses become links; a bare domain stays text", () => {
  const html = renderMarkdown("See www.example.com, https://example.com/a or someone@example.com.");
  assert.match(html, /See www\.example\.com,/);
  assert.match(html, /<a href="https:\/\/example\.com\/a">https:\/\/example\.com\/a<\/a>/);
  assert.match(html, /<a href="mailto:someone@example\.com">someone@example\.com<\/a>/);
});
