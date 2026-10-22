import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import ts from "typescript";

const pkg = JSON.parse(await readFile("package.json", "utf8"));
const stylesheet = await readFile(pkg.exports["./style.css"], "utf8");
const entry = await readFile(pkg.exports["."].types, "utf8");
assert(stylesheet.trim(), "The public stylesheet must be non-empty");
assert(entry.trim(), "The public declaration entry must be non-empty");
for (const name of ["background", "foreground", "muted", "border", "accent", "error"]) {
  assert(new RegExp(`--thread-spool-${name}\\s*:`).test(stylesheet), `Missing theme input: ${name}`);
}
for (const name of ["root", "comment", "form", "reply", "prose"]) {
  assert(new RegExp(`\\.thread-spool-${name}(?![\\w-])`).test(stylesheet), `Missing stable hook: ${name}`);
}
assert(!/:global\(|:local\(/.test(stylesheet), "CSS Modules selectors must be compiled");
const publicHooks = new Set(["root", "comment", "form", "reply", "prose"]);
const scopedClass = /^_[A-Za-z0-9]+_[A-Za-z0-9]+_\d+$/;
for (const match of stylesheet.matchAll(/(?<![A-Za-z0-9_-])\.([A-Za-z_][A-Za-z0-9_-]*)/g)) {
  const name = match[1];
  if (name.startsWith("thread-spool-")) {
    assert(publicHooks.has(name.slice("thread-spool-".length)), `Internal global class escaped CSS Modules: ${match[0]}`);
  } else {
    assert(scopedClass.test(name), `Internal global class escaped CSS Modules: ${match[0]}`);
  }
}
for (const name of ["AvatarProps", "CommentContentProps", "SignInPromptProps", "ThreadSpoolClassNames", "ThreadSpoolComponents"]) {
  assert(entry.includes(name), `Missing public customization type: ${name}`);
}
const files = ts.sys.readDirectory(resolve("dist"), [".d.ts"], undefined, ["**/*"]);
let declarationText = "";
for (const file of files) {
  const text = await readFile(file, "utf8");
  declarationText += text;
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  function visit(node) {
    assert(!(ts.isStringLiteral(node) && node.text.startsWith("@/")), `Source alias remains in ${file}`);
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      assert(!node.moduleSpecifier.text.endsWith(".css"), `Source CSS import remains in ${file}`);
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
}
assert(/classNames\??:/.test(declarationText), "Missing classNames prop");
assert(/components\??:/.test(declarationText), "Missing components prop");
console.log(`Public CSS artifact/hook contract passed: customization exports and ${files.length} alias-free declarations.`);
