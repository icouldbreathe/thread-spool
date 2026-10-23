import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cp, mkdtemp, readFile, readdir, realpath, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { build } from "vite";
import react from "@vitejs/plugin-react";
import ts from "typescript";

const repository = resolve(import.meta.dirname, "..");
const packageDirectory = resolve(process.argv[2] ?? repository);
const manifest = JSON.parse(await readFile(join(packageDirectory, "package.json"), "utf8"));
const temporary = await realpath(await mkdtemp(join(tmpdir(), "thread-spool-consumer-")));
const consumer = join(temporary, "app");
const keep = process.env.THREAD_SPOOL_KEEP_CONSUMER === "1";

function run(command, args, cwd = repository, capture = false) {
  const result = spawnSync(command, args, {
    cwd, encoding: "utf8", stdio: capture ? "pipe" : "inherit",
  });
  if (result.error) throw result.error;
  assert.equal(result.status, 0, `${command} ${args.join(" ")} failed${capture ? `\n${result.stdout}\n${result.stderr}` : ""}`);
  return result.stdout;
}

async function files(directory) {
  const result = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    result.push(...(entry.isDirectory() ? await files(path) : [path]));
  }
  return result;
}

async function installedVersion(name) {
  return JSON.parse(await readFile(join(repository, "node_modules", name, "package.json"), "utf8")).version;
}

try {
  run("pnpm", ["--dir", packageDirectory, "pack", "--pack-destination", temporary], repository, true);
  const archives = (await readdir(temporary)).filter(name => name.endsWith(".tgz"));
  assert.equal(archives.length, 1);
  const archive = join(temporary, archives[0]);
  const packedFiles = run("tar", ["-tzf", archive], repository, true).trim().split("\n");
  console.log(`Checking pnpm archive: ${packedFiles.length} files, ${(await stat(archive)).size} bytes.`);
  assert(packedFiles.every(file => /^package\/(?:dist\/|package\.json$|README\.md$|LICENSE$)/.test(file)), "Archive contains unexpected source or files");
  assert(!packedFiles.some(file => /\.cjs$|\.umd(?:[.-]|$)/i.test(file)), "Only ESM may ship");
  run(join(repository, "node_modules/.bin/publint"), ["run", archive, "--strict"]);
  run(join(repository, "node_modules/.bin/attw"), [archive, "--profile", "esm-only", "--format", "ascii", "--no-color", "--no-emoji", "--entrypoints", "."]);

  await cp(join(repository, "consumer"), join(consumer, "consumer"), { recursive: true });
  await cp(join(repository, "consumer.html"), join(consumer, "consumer.html"));
  const dependencies = { [manifest.name]: `file:${archive}` };
  for (const name of ["react", "react-dom", "@tanstack/react-query", "@types/react", "@types/react-dom"]) {
    dependencies[name] = await installedVersion(name);
  }
  // Tools run from the repository; the application gets only explicit peers,
  // their types and the archive. No symlink or alias points back to source.
  await writeFile(join(consumer, "package.json"), JSON.stringify({ private: true, type: "module", dependencies }, null, 2));
  run("npm", ["install", "--ignore-scripts", "--no-package-lock", "--no-audit", "--no-fund", "--cache", join(tmpdir(), "thread-spool-npm-cache")], consumer);
  const installed = join(consumer, "node_modules", manifest.name);
  assert((await realpath(installed)).startsWith(`${consumer}/`), "Library must be installed outside repository resolution");
  const packedManifest = JSON.parse(await readFile(join(installed, "package.json"), "utf8"));
  assert.deepEqual(packedManifest.exports, {
    ".": { types: "./dist/index.d.ts", import: "./dist/index.js" },
    "./style.css": "./dist/style.css",
  });
  assert.deepEqual(packedManifest.sideEffects, ["**/*.css"]);
  assert(!packedManifest.main && !packedManifest.module);
  assert(packedManifest.peerDependencies["@tanstack/react-query"]);
  assert(!packedManifest.dependencies["@tanstack/react-query"]);
  assert(!packedManifest.dependencies["@tanstack/react-query-devtools"]);
  for (const target of [packedManifest.types, ...Object.values(packedManifest.exports["."]), packedManifest.exports["./style.css"]]) {
    assert((await stat(resolve(installed, target))).isFile(), `Missing packed target: ${target}`);
  }
  const distribution = await files(join(installed, "dist"));
  const jsFiles = distribution.filter(file => /\.m?js$/.test(file));
  assert.equal(distribution.filter(file => file.endsWith(".css")).length, 1);
  const imports = new Set();
  for (const file of distribution.filter(file => /\.(?:m?js|[cm]?ts)$/.test(file))) {
    const text = await readFile(file, "utf8");
    assert(!text.includes(repository) && !text.includes("@/"), `Source path leaked: ${file}`);
    if (!jsFiles.includes(file)) continue;
    assert(!text.includes("import.meta.env"), "Library must not need Vite globals");
    assert(!text.includes("react-query-devtools"), "Devtools must not ship");
    const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
    assert(ts.isExternalModule(source), `Runtime artifact must use ESM syntax: ${file}`);
    const specifiers = new Set();
    function visit(node) {
      if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier) {
        specifiers.add(node.moduleSpecifier.text);
      }
      if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
        assert(node.arguments.length && ts.isStringLiteralLike(node.arguments[0]), `Dynamic import must have an auditable literal target: ${file}`);
        specifiers.add(node.arguments[0].text);
      }
      ts.forEachChild(node, visit);
    }
    visit(source);
    for (const specifier of specifiers) {
      assert(!specifier.endsWith(".css"), "SSR must not need a CSS loader");
      if (specifier.startsWith(".")) {
        assert((await stat(resolve(dirname(file), specifier))).isFile(), `Missing JS chunk: ${specifier}`);
      } else {
        const name = specifier.startsWith("@") ? specifier.split("/").slice(0, 2).join("/") : specifier.split("/")[0];
        assert(packedManifest.dependencies[name] || packedManifest.peerDependencies[name], `Undeclared runtime dependency: ${name}`);
        imports.add(name);
      }
    }
  }
  for (const name of ["react", "@tanstack/react-query", "@floating-ui/react", "react-error-boundary"]) {
    assert(imports.has(name), `Runtime dependency must stay external: ${name}`);
  }
  run(process.execPath, [join(repository, "scripts/check-css-artifacts.mjs"), join(installed, "dist"), "index.js"]);
  run(process.execPath, ["consumer/package-ssr.mjs"], consumer);
  if (process.env.THREAD_SPOOL_SSR_NODE) run(process.env.THREAD_SPOOL_SSR_NODE, ["consumer/package-ssr.mjs"], consumer);

  const compilerOptions = {
    target: "ES2023", lib: ["ES2023", "DOM"], jsx: "react-jsx", strict: true,
    skipLibCheck: false, noEmit: true, verbatimModuleSyntax: true, types: [],
  };
  for (const [name, module, include] of [
    ["node-next", "NodeNext", ["consumer/node-next.mts", "consumer/contract.tsx"]],
    ["bundler", "ESNext", ["consumer/main.tsx", "consumer/adapter.ts", "consumer/contract.tsx", "consumer/node-next.mts", "consumer/browser.d.ts"]],
  ]) {
    await writeFile(join(consumer, `tsconfig.${name}.json`), JSON.stringify({
      compilerOptions: { ...compilerOptions, module, moduleResolution: name === "node-next" ? "NodeNext" : "Bundler" }, include,
    }));
    run(process.execPath, [join(repository, "node_modules/typescript/bin/tsc"), "-p", `tsconfig.${name}.json`], consumer);
  }

  const modules = new Set();
  await build({
    root: consumer, configFile: false, plugins: [react(), {
      name: "audit-packed-consumer-modules",
      moduleParsed(info) { modules.add(info.id); },
    }],
    build: { outDir: "production", minify: true, rolldownOptions: { input: join(consumer, "consumer.html") } },
  });
  for (const id of modules) {
    if (id.includes("node_modules/")) assert(id.startsWith(`${consumer}/`), `Dependency escaped isolated consumer: ${id}`);
    assert(!id.startsWith(`${repository}/src/`), "Source fallback is forbidden");
    assert(!id.includes("react-query-devtools"), "Production consumer must not include Devtools");
  }
  // The library and host both import the exact same React/Query modules in
  // this build. A nested peer copy or bundled JSX runtime fails the audit.
  for (const name of ["react", "react-dom", "@tanstack/react-query"]) {
    const marker = `/node_modules/${name}/`;
    const paths = [...modules].filter(id => id.includes(marker));
    assert(paths.length, `Host peer absent from production build: ${name}`);
    assert(paths.every(id => id.startsWith(`${consumer}/node_modules/${name}/`)), `Duplicate peer: ${name}`);
  }
  const output = await files(join(consumer, "production"));
  const productionCSS = (await Promise.all(output.filter(file => file.endsWith(".css")).map(file => readFile(file, "utf8")))).join("\n");
  const productionJS = (await Promise.all(output.filter(file => file.endsWith(".js")).map(file => readFile(file, "utf8")))).join("\n");
  await writeFile(join(temporary, "production.css"), productionCSS);
  await writeFile(join(temporary, "index.js"), productionJS);
  // Consumer CSS also includes host-only selectors; validate package mappings
  // against the production JS, using the package's focused stylesheet contract.
  await cp(join(installed, "dist/style.css"), join(temporary, "style.css"));
  run(process.execPath, [join(repository, "scripts/check-css-artifacts.mjs"), temporary, "index.js", join(temporary, "production.css")]);
  for (const match of (await readFile(join(installed, "dist/style.css"), "utf8")).matchAll(/--thread-spool-[a-z]+:/g)) {
    assert(productionCSS.includes(match[0]), `Package CSS was tree-shaken: ${match[0]}`);
  }
  for (const hook of ["root", "comment", "form", "reply", "prose"]) assert(productionCSS.includes(`.thread-spool-${hook}`));
  console.log(`Packed archive, validators, SSR, NodeNext/bundler types and production CSS/peer checks passed (${packedFiles.length} packed files).`);
  if (keep) console.log(`Production consumer retained: ${consumer}/production/consumer.html`);
} finally {
  if (!keep) await rm(temporary, { recursive: true, force: true });
}
