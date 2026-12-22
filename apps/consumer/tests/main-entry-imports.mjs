import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

// The default UI entry must not load Zod, which belongs to the optional `./schema` entry.
// This follows the built entry's static and dynamic imports through its shared chunks.
const specifier = /(?:\bfrom\s*|\bimport\s*\(?\s*)["']([^"']+)["']/g;

const packages = new Set();
const visited = [];
const pending = [import.meta.resolve("@icouldbreathe/thread-spool")];

while (pending.length > 0) {
  const url = pending.pop();
  if (visited.includes(url)) continue;

  visited.push(url);

  const source = readFileSync(fileURLToPath(url), "utf8");
  for (const [, target] of source.matchAll(specifier)) {
    if (target.startsWith(".")) pending.push(new URL(target, url).href);
    else packages.add(target);
  }
}

assert(packages.has("react"), "The scan found no imports in the built entry");

const zod = [...packages].filter((name) => name === "zod" || name.startsWith("zod/"));
assert.deepEqual(zod, [], "The main entry or one of its chunks imports Zod");

console.log(
  `The main entry imports no Zod across ${visited.length} files: ${[...packages].sort().join(", ")}.`,
);
