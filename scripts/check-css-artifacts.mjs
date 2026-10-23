import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { transform } from "lightningcss";
import ts from "typescript";

// Validate emitted CSS without depending on either bundler's naming pattern.
const directory = resolve(process.argv[2] ?? "dist");
const css = await readFile(resolve(directory, "style.css"), "utf8");
const js = await readFile(resolve(directory, process.argv[3] ?? "index.js"), "utf8");
const hooks = new Set(["root", "comment", "form", "reply", "prose"].map(name => `thread-spool-${name}`));
const classes = new Set();
const layers = new Set();
const keyframes = new Set();
const jsTokens = new Set();
const mappedClasses = new Set();
let styles = 0;

// Parse string literals rather than searching substrings ("class" must not
// match "classSuffix"). The explicit private namespace is shared with the
// build naming policy and survives production minification and inlining.
const source = ts.createSourceFile("index.js", js, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
function inspectJS(node) {
  if (ts.isStringLiteralLike(node)) {
    for (const token of node.text.split(/\s+/)) {
      jsTokens.add(token);
      if (token.startsWith("thread_spool_")) mappedClasses.add(token);
    }
  }
  ts.forEachChild(node, inspectJS);
}
inspectJS(source);

function inspectSelector(selector) {
  for (const part of selector) {
    if (part.type === "class") classes.add(part.name);
    for (const nested of part.selectors ?? []) inspectSelector(nested);
  }
}

assert(!/:global\(|:local\(|@import\b/.test(css), "Module escapes/imports must be compiled");
transform({
  filename: "style.css",
  code: Buffer.from(css),
  visitor: {
    Rule(rule) {
      if (rule.type === "layer-block") layers.add(rule.value.name.join("."));
      if (rule.type === "layer-statement") {
        for (const name of rule.value.names) layers.add(name.join("."));
      }
      if (rule.type === "keyframes") keyframes.add(rule.value.name.value);
      if (rule.type !== "style") return;
      styles++;
      for (const selector of rule.value.selectors) {
        inspectSelector(selector);
        const first = selector[0];
        const root = first?.type === "pseudo-class" && first.kind === "where" &&
          first.selectors.length === 1 && first.selectors[0].length === 1 &&
          first.selectors[0][0].type === "class" && first.selectors[0][0].name === "thread-spool-root";
        // Nested selectors inherit the root-scoped parent in the compiled CSS.
        assert(root || first?.type === "nesting", `Unscoped selector: ${JSON.stringify(selector)}`);
      }
    },
  },
});
assert.deepEqual([...layers], ["thread-spool.theme", "thread-spool.base", "thread-spool.components"]);
for (const hook of hooks) assert(classes.has(hook), `Missing hook: ${hook}`);
for (const name of classes) {
  if (hooks.has(name)) continue;
  assert(!name.startsWith("thread-spool-"), `Private global hook: ${name}`);
  assert(name.startsWith("thread_spool_"), `Private class lacks the build namespace: ${name}`);
  assert(jsTokens.has(name), `CSS class has no exact JS mapping: ${name}`);
}
assert(mappedClasses.size, "No private CSS module mappings found in JS");
for (const name of mappedClasses) {
  // CSS Modules also exports pulse, which is animation-only. loadingEntry is
  // both a class and a keyframe, so its selector must still be present.
  if (name.endsWith("_pulse") && keyframes.has(name)) continue;
  assert(classes.has(name), `JS maps a class missing from CSS: ${name}`);
}
for (const name of ["background", "foreground", "muted", "border", "accent", "error"]) {
  assert(css.includes(`--thread-spool-${name}:`), `Missing theme input: ${name}`);
}
assert.equal(keyframes.size, 2, "Both loading animations must ship");
for (const original of ["pulse", "loadingEntry"]) {
  assert(!keyframes.has(original), `Unscoped keyframe: ${original}`);
  const emitted = [...keyframes].filter(name => name.includes(original));
  assert.equal(emitted.length, 1, `Missing scoped keyframe: ${original}`);
  const animations = [...css.matchAll(/animation(?:-name)?:([^;}]+)/g)].map(match => match[1]);
  assert(animations.some(value => value.split(/[\s,]+/).includes(emitted[0])), `Missing animation reference: ${emitted[0]}`);
}
assert(css.includes("prefers-reduced-motion"), "Reduced-motion rules must ship");
if (process.argv[4]) {
  const productionClasses = new Set();
  const productionKeyframes = new Set();
  function collect(selector) {
    for (const part of selector) {
      if (part.type === "class") productionClasses.add(part.name);
      for (const nested of part.selectors ?? []) collect(nested);
    }
  }
  transform({
    filename: "production.css",
    code: await readFile(resolve(process.argv[4])),
    visitor: {
      Rule(rule) {
        if (rule.type === "style") rule.value.selectors.forEach(collect);
        if (rule.type === "keyframes") productionKeyframes.add(rule.value.name.value);
      },
    },
  });
  for (const name of classes) assert(productionClasses.has(name), `Class lost from production CSS: ${name}`);
  for (const name of keyframes) assert(productionKeyframes.has(name), `Animation lost from production CSS: ${name}`);
}
console.log(`CSS artifact passed: ${styles} scoped rules, ${classes.size} classes, ordered layers, six theme inputs and two scoped animations.`);
