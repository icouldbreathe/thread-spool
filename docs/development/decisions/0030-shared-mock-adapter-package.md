---
title: Source workbench, shared mock adapter and independent verification consumer
type: decision
id: ADR-0030
status: approved
date: "2026-12-16"
supersedes:
  - ADR-0015
superseded_by: null
---

# Decision 0030: Source workbench, shared mock adapter and independent verification consumer

Approved on 2026-12-16. Supersedes
[ADR-0015](https://github.com/icouldbreathe/thread-spool/blob/1a61058ddb5891c2d9d7493e299daee0584ea3c0/docs/development/decisions/0015-workbench-and-verification-consumer.md).

## Context

The workbench's in-memory backend lives inside the workbench app. The docs site
demo needs the same backend, and copying it would let the two drift. The
consumer cannot share it: CI installs the consumer outside the workspace from the
packed library archive alone, and npm cannot resolve an unpublished private
workspace package.

## Decision

Keep one published library, the private apps, a shared private mock adapter and
the optional private backend example. Use one pnpm workspace and lockfile;
projects declare their dependencies.

`apps/workbench` owns one source-based Storybook instance for component stories
and discussion development. Source aliases and private component imports are
confined to this development app. Its datasets, viewers, latency, holds, failure
simulation, story interactions and source CSS belong here. Library source tests
retain local mocks/data and do not depend on this app or the mock adapter.

`packages/mock-adapter` (`@thread-spool/mock-adapter`) owns the in-memory
`ThreadSpoolAdapter`, its seed helpers and a Markdown renderer with raw HTML
disabled, so the mock renders safe HTML as a backend would
([ADR-0021](https://github.com/icouldbreathe/thread-spool/blob/1a61058ddb5891c2d9d7493e299daee0584ea3c0/docs/development/decisions/0021-comment-domain-content-and-author-accounts.md)). Each app
supplies its own seed data, viewer and request wrapper; permissions are fixed.
It is private and never published, exports TypeScript source with no build step,
and depends on the library only as a peer and development dependency. The
library never imports it, and it is not part of the library build or package
checks. Apps compile it from source; its own tests and checks run in CI with the
workbench's.

`apps/consumer` is a minimal Vite application consuming built public exports and
public CSS, with no source aliases or fallback. It owns public bundler/NodeNext
type checks, skeleton SSR in both provider modes, production browser checks, and
small verification adapters/data. It imports no workbench or mock adapter code and
has no custom control panel or Storybook dependency. Its browser tests may directly
control adapter failures through a small verification hook.

CI copies the consumer outside the workspace, substitutes its library dependency
with the actual packed archive, installs with npm, and runs the same non-browser
checks and Vite build. Preserve strict `skipLibCheck: false` public checks and
SSR on the documented minimum Node runtime. Browser checks run once for each
app in the workspace; do not duplicate them for archive installation.

Only the library is published. Root commands coordinate standard tools. Retain
pinned direct app dependencies, independent npm transitive resolution, publint,
attw, and the optional backend example's separate environment and live checks.

## Alternatives and consequences

Keeping the backend in the workbench and copying it into the docs site avoids a
package but duplicates behavior that must stay equivalent. Publishing or building
the mock adapter adds release and build work for a development aid and risks it
becoming supported API. Making the consumer use it would break archive-only
installation and tie package verification data to development and demo data; the
consumer's own adapter also shows that a host can write one against public types.

The shared package adds a manifest and a markdown-it dependency. Apps must
compile its source, so their aliases and type checks cover it. Component story
authoring and demo data can change without altering package verification.

## References

- [Architecture](../ARCHITECTURE.md)
- [Mock adapter](../../../packages/mock-adapter/README.md)
- [Workbench](../../../apps/workbench/README.md)
- [Consumer](../../../apps/consumer/README.md)
- [Verification workflow](../../../.github/workflows/check.yml)
