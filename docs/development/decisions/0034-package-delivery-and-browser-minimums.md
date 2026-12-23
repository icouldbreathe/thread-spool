---
title: ESM-only delivery, runtime dependencies and browser minimums
type: decision
id: ADR-0034
status: approved
date: "2026-12-22"
supersedes:
  - ADR-0008
---

# Decision 0034: ESM-only delivery, runtime dependencies and browser minimums

## Status and scope

Approved on 2026-12-22. Supersedes
[ADR-0008](https://github.com/icouldbreathe/thread-spool/blob/d86c607f76022928f9616b1b5bc756b9645770e9/docs/development/decisions/0008-package-delivery.md).

Covers what the published package contains, what it depends on, and which runtimes and
browsers it is built for. The one new decision is the browser minimums. The rest is
carried forward, without the line on keeping Floating UI, which
[ADR-0031](0031-native-browser-controls.md) replaced.

## Context

ADR-0008 set the build targets to Chrome and Edge 124, Firefox 125 and Safari 17.4. The
library's styles have since come to need newer versions of Firefox and Safari. Thread
lines use relative colours without a fallback, so those targets included browsers that
the library does not fully work in.

A target only controls how the build converts syntax. It adds no missing browser
features, so a target below what the code needs promises something the library cannot do.

## Decision

### Browser minimums

The minimum is the lowest version that has every feature the library depends on:

| Browser | Minimum | Set by |
| --- | --- | --- |
| Chrome and Edge | 123 | `light-dark()`, for the default dark colours |
| Firefox | 128 | Relative colours, for the thread lines |
| Safari | 18 | Relative colours, for the thread lines |
| Safari on iOS | 18.3 | Closing the form help with a press outside it |

- JavaScript and CSS are built for the same versions.
- The build converts syntax only and adds no polyfills.
- A feature that needs a newer version must be optional: without it, everything still
  works. ADR-0031 lists what happens without the optional features of menus and popovers.
- Making a newer feature necessary raises the minimum, which needs a new decision.

### Package contents

- The project publishes one package, `@icouldbreathe/thread-spool`, as ES modules only.
  There is no CommonJS, UMD, AMD or browser-global build, and no promise that `require()`
  works.
- CSS is a separate export, `./style.css`. JavaScript never loads it, and the manifest
  marks it as a side effect so that bundlers keep it.
- Type declarations are complete, and resolve under bundler and NodeNext resolution. They
  need no source aliases, and refer to no missing files or source CSS.
- The archive contains every file that the exports name.
- Importing and rendering the root entry on a server needs no browser globals and no CSS
  loader. The tested minimum is Node 22.0.0. Development needs a newer version, which is a
  separate requirement.

### Dependencies

- React and React DOM, with their runtime subpaths, are external peers, so the library
  uses the host's copy.
- Libraries that the implementation needs are ordinary dependencies.
- Devtools belong to the project that uses them, in development only. They reach neither
  the library's source nor a production build.
- The library requires no authentication or state library of the host, such as Supabase or
  Nano Stores.

## Alternatives and consequences

- **Keeping the old targets** would cover about 0.8 points more of global use, but the
  thread lines would not work as designed in the extra versions.
- **Vite's default targets** (Chrome and Edge 111, Firefox 114, Safari 16.4) would cover
  about 4 points more than these minimums. The library would need a fallback for each
  newer feature.
- **Waiting for every optional feature** would exclude many current browsers, for
  improvements that the library works without.
- **UMD or CommonJS builds** would add variants to maintain. The old UMD build could not
  resolve the JSX runtime.
- **Bundling React** risks a second copy at runtime.
- **Rewriting declarations after the build** adds upkeep and chances of invalid output.

These minimums cover an estimated 86.1% to 87.4% of global use, against 86.9% to 88.2%
before (browserslist 4.28.9, caniuse-lite 1.0.30001810).

The accepted costs are that older browsers are not supported, and that hosts which need
CommonJS cannot use the package. The build tool can be replaced by any other that meets
these rules.

## Evidence and related decisions

- The built package is byte-for-byte the same for the old and the new targets, so the
  change affects what is promised and not what is shipped.
- The versions come from MDN's browser compatibility data. The one for iOS comes from
  [web.dev](https://web.dev/blog/popover-baseline). The library has not been tested in
  these versions; browser tests run in a recent Chromium only.
- [Issue 52](https://github.com/icouldbreathe/thread-spool/issues/52): the options that
  were compared
- [Package delivery reference](../reference/package-delivery.md)
- [Manifest](../../../packages/thread-spool/package.json) and
  [build configuration](../../../packages/thread-spool/tsdown.config.ts)
- [Migration choices and
  alternatives](https://github.com/icouldbreathe/thread-spool/blob/cd68e8f831b8e4cbaeac8157f07d55dd8dd0731f/docs/plans/tsdown-migration/plan.md#agreed-decisions)
- [Installed archive and minimum-runtime
  verification](https://github.com/icouldbreathe/thread-spool/blob/1a61058ddb5891c2d9d7493e299daee0584ea3c0/docs/development/decisions/0009-consumer-and-archive-verification.md)
