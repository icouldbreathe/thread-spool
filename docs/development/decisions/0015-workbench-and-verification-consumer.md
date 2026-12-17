---
title: Source Storybook workbench and independent verification consumer
type: decision
id: ADR-0015
status: superseded
date: "2026-11-05"
supersedes:
  - ADR-0009
superseded_by:
  - ADR-0030
---

# Decision 0015: Source Storybook workbench and independent verification consumer

Superseded by [ADR-0030](0030-shared-mock-adapter-package.md).

Approved on 2026-11-05. Supersedes
[ADR-0009](0009-consumer-and-archive-verification.md).

## Context

The combined development and verification app made whole-discussion Storybook
useful, but individual private component stories require library source access.
A source-based development environment cannot prove that installed public exports
and stylesheet work independently. Keeping both responsibilities in one build
would weaken that distinction or require multiple Storybook configurations.

## Decision

Keep one published library, two private apps, and the optional private backend
example. Use one pnpm workspace and lockfile; projects declare their dependencies.

`apps/workbench` owns one source-based Storybook instance for component stories
and discussion development. Source aliases and private component imports are
confined to this development app. Its fixture runtime, adapter contract checks,
story interactions and source CSS belong here. Library source tests retain local
mocks/data and do not depend on this app.

`apps/consumer` is a minimal Vite application consuming built public exports and
public CSS, with no source aliases or fallback. It owns public bundler/NodeNext
type checks, skeleton SSR in both provider modes, production browser checks, and
small verification adapters/data. It imports no workbench code and has no custom
control panel or Storybook dependency. Its browser tests may directly control
adapter failures through a small verification hook.

CI copies the consumer outside the workspace, substitutes its library dependency
with the actual packed archive, installs with npm, and runs the same non-browser
checks and Vite build. Preserve strict `skipLibCheck: false` public checks and
SSR on the documented minimum Node runtime. Browser checks run once for each
app in the workspace; do not duplicate them for archive installation.

Only the library is published. Root commands coordinate standard tools. Retain
pinned direct app dependencies, independent npm transitive resolution, publint,
attw, and the optional backend example's separate environment and live checks.

## Alternatives and consequences

A combined source/built Storybook saves an app but makes verification ownership
and provider identity harder to reason about. Two Storybook instances separate
imports but duplicate development tooling. Promoting private components to public
exports solely to write stories would expand the supported API unnecessarily.

The separate consumer adds a manifest, build configuration and a small adapter.
Its data deliberately remains independent from the workbench fixture so changing
playground defaults cannot alter package verification. Component story authoring
can evolve without changing the package verification build or archive setup.

## References

- [Architecture](../ARCHITECTURE.md)
- [Workbench](../../../apps/workbench/README.md)
- [Consumer](../../../apps/consumer/README.md)
- [Verification workflow](../../../.github/workflows/check.yml)
