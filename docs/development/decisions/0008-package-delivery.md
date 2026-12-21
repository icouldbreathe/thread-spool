---
title: ESM-only delivery and explicit runtime dependencies
type: decision
id: ADR-0008
status: approved
date: "2026-10-24"
supersedes: null
superseded_by: null
---

# Decision 0008: ESM-only delivery and explicit runtime dependencies

## Status and scope

Approved on 2026-10-24.

## Context

Multiple module formats and declaration-repair scripts increased delivery
complexity. The historical UMD browser-global output could not resolve the JSX
runtime. Public types and styles must work from an installed archive, including
server environments without browser globals or CSS loaders.

## Decision

Publish one `@icouldbreathe/thread-spool` package with a public ESM root and
explicit `./style.css` export. The manifest declares `types` and an `import`
condition; provide no CJS, UMD, AMD, browser-global artifact or `require()`
compatibility promise. Runtime-specific `require(esm)` interoperability is
outside that promise.

Ship complete declarations resolving under bundler and ESM NodeNext resolution
without source aliases, missing targets or source CSS edges. Keep CSS separate
from built JavaScript, preserve stylesheet side effects and include all export
targets in the archive. Importing/rendering the ESM entry during SSR requires
neither browser globals nor a CSS loader.

Keep React and React DOM, including runtime subpaths, as external peers so the
React implementation uses the host runtime.

Keep Floating UI and the error boundary as ordinary implementation dependencies.
Keep Devtools consumer-owned and development-only, outside published library
source and production consumer output. No mandatory host-auth/state dependencies
such as Supabase or Nano Stores belong in the library.

Distinguish runtime support from toolchain requirements: the recorded tested
SSR floor is Node 22.0.0, while development requires Node 24.15+ in the 24.x
line. Fixed syntax targets are Chrome/Edge 124, Firefox 125 and Safari 17.4.
Transforms add no runtime polyfills, and target settings do not prove testing
of every historical browser/peer combination. Future support-floor changes
require an explicit compatibility decision and updated evidence.

## Alternatives and consequences

Retaining UMD/CJS adds build and compatibility variants outside the intended
ESM contract. Bundling React risks a separate runtime. Rewriting declarations
after emission adds maintenance and opportunities for invalid output.

ESM-only narrows consumer compatibility deliberately. Integrated JS/declaration
generation reduces repair work; the build tool and its exact versions remain
replaceable if another build satisfies these delivery constraints.

## Evidence

- [Package-delivery reference](../reference/package-delivery.md)
- [Migration choices and alternatives](https://github.com/icouldbreathe/thread-spool/blob/cd68e8f831b8e4cbaeac8157f07d55dd8dd0731f/docs/plans/tsdown-migration/plan.md#agreed-decisions)
- [Manifest](../../../packages/thread-spool/package.json)
- [Build configuration](../../../packages/thread-spool/tsdown.config.ts)
- [Installed archive and minimum-runtime verification](https://github.com/icouldbreathe/thread-spool/blob/1a61058ddb5891c2d9d7493e299daee0584ea3c0/docs/development/decisions/0009-consumer-and-archive-verification.md)
