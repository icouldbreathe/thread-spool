import { readFile, writeFile } from "node:fs/promises";
import { relative, resolve, dirname, sep } from "node:path";
import ts from "typescript";

// Run after Vite has emptied dist. Only public-entry dependencies are emitted.
const output = resolve("dist");
const files = ts.sys.readDirectory(output, [".d.ts"], undefined, ["**/*"]);
const emittedFiles = new Set(files.map(file => resolve(file)));

// Declarations ship as ESM ("type": "module"), so every relative specifier
// needs an explicit .js extension and directory targets an explicit index.
function emittedTargetFor(base) {
  for (const candidate of [`${base}.d.ts`, resolve(base, "index.d.ts")]) {
    const absolute = resolve(candidate);
    if (emittedFiles.has(absolute)) return absolute;
  }
  return null;
}

for (const file of files) {
  let text = await readFile(file, "utf8");
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const edits = [];
  function visit(node) {
    // Styles ship via the public style.css export; declarations need no CSS
    // side effects pointing at source paths that do not exist in the package.
    if (ts.isImportDeclaration(node) && !node.importClause &&
        ts.isStringLiteral(node.moduleSpecifier) && node.moduleSpecifier.text.endsWith(".css")) {
      edits.push({ start: node.getStart(source), end: node.end, value: "" });
      return;
    }
    const parent = node.parent;
    const isModuleSpecifier = parent && (
      ((ts.isImportDeclaration(parent) || ts.isExportDeclaration(parent)) && parent.moduleSpecifier === node) ||
      (ts.isLiteralTypeNode(parent) && ts.isImportTypeNode(parent.parent)) ||
      ts.isExternalModuleReference(parent)
    );
    if (isModuleSpecifier && ts.isStringLiteral(node) &&
        (node.text.startsWith("@/") || node.text.startsWith(".")) && !node.text.endsWith(".css")) {
      const stem = node.text.replace(/\.js$/, "");
      const base = stem.startsWith("@/")
        ? resolve(output, stem.slice(2))
        : resolve(dirname(file), stem);
      const target = emittedTargetFor(base);
      if (!target) {
        throw new Error(`Declaration specifier ${node.text} in ${file} has no emitted target.`);
      }
      let specifier = relative(dirname(file), target).split(sep).join("/")
        .replace(/\.d\.ts$/, ".js");
      if (!specifier.startsWith(".")) specifier = `./${specifier}`;
      const resolved = ts.resolveModuleName(specifier, file, {
        module: ts.ModuleKind.NodeNext,
        moduleResolution: ts.ModuleResolutionKind.NodeNext,
      }, ts.sys).resolvedModule?.resolvedFileName;
      if (!resolved || resolve(resolved) !== target) {
        throw new Error(`Declaration specifier ${node.text} in ${file} does not resolve to its emitted target as ${specifier}.`);
      }
      if (specifier !== node.text) {
        edits.push({ start: node.getStart(source), end: node.end, value: JSON.stringify(specifier) });
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  if (edits.length === 0) continue;
  for (const edit of edits.sort((a, b) => b.start - a.start)) {
    text = text.slice(0, edit.start) + edit.value + text.slice(edit.end);
  }
  await writeFile(file, text);
}

console.log(`Prepared ${files.length} public-entry declaration files with package-resolvable specifiers.`);
