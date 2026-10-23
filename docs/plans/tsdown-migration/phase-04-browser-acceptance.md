---
title: Production Browser Acceptance
type: phase-brief
initiative: tsdown-migration
phase: 4
status: completed
depends_on:
  - phase-03-tsdown-swap
---

# Production browser acceptance

Execution: 2026-10-23 under the bounded checks in the [migration plan](plan.md).
The final normal tsdown build passed the unchanged packed harness before these
checks. The retained consumer is served from
`/tmp/thread-spool-consumer-giV4kU/app/production` at
`http://127.0.0.1:4175/consumer.html`.

## Browser evidence

Checked the production build from the installed archive in the in-app browser,
with no source aliases or Vite development server supplying library code:

| Required check | Observation |
| --- | --- |
| Default/night themes and independent roots | Both rendered side by side at a 1440px viewport with fixed narrow discussion widths. Colors matched the baseline: default white / `rgb(15, 23, 42)`, night `rgb(11, 18, 32)` / `rgb(226, 232, 240)`. Fluid layout was checked first. |
| Host classes and replacements | Night avatar replacements retained package classes and theme; custom comment border radius computed to 16px. All root/comment/form/reply hooks remained in the production CSS. |
| 320px and 390px | Both root client/scroll widths were exactly 320/320 and 390/390 respectively. Long names and links wrapped without root overflow. A 320px discussion's code block scrolled internally (280px client width / 2880px content). |
| Guest validation and errors | Submitting without a name showed `Name cannot be empty`. A deliberately rejected mutation showed the fixture error and allowed retry. |
| Create and pending | Slow guest submission disabled name/body and showed `Posting..` / loading controls. The created guest comment then appeared and the body field cleared. |
| Edit and reply | Editing the authenticated author's comment showed `Updated!` and the changed content; reply submission showed `Posted!` and the reply appeared after query invalidation/refetch. |
| Keyboard focus | Tab from Information focused the collapse button with a 2px solid night-accent outline (`rgb(147, 197, 253)`). Keyboard Enter collapsed and reopened the discussion with the correct accessible state. |
| Reply path | Loaded the next reply page, observed the third fixture reply and the submitted reply, collapsed through the SVG branch, and reopened with `View 6 replies`. |
| Root-owned portal | Night Information tooltip remained beneath the night root with background `rgb(23, 32, 51)` and foreground `rgb(226, 232, 240)`; Escape dismissed it. |
| Semantic prose | Strong/emphasis, lists, quotation, long link and code block remained styled and contained. |
| Normal motion | With reduced motion off, the loading wrapper computed to scoped `OEH9vW_loadingEntry`, 0.2s. Artifact checks verified both scoped keyframes, matching references and the emitted reduced-motion rules. |

Fixture edits were reset after the checks. The expected rejected-mutation console
message was a deliberate fixture action, not a package-loading failure. The
temporary responsive viewport override is reset after inspection.

## Reduced-motion acceptance — 2026-10-23

The automated browser reported `prefers-reduced-motion: reduce` as false and
exposed no media-preference emulation capability. Source tests cover reduced-motion
logic and emitted CSS/rules passed artifact checks. The user then manually
checked the final production consumer with reduced motion enabled, in response
to the request covering spinner/skeleton/highlight and collapse behavior, and
reported: "yes, seems to be okay". This satisfies the live reduced-motion gate;
it is manual acceptance, separate from the automated normal-motion observations.

## Final verification

After browser checks, this exact sequence exited 0:

```bash
pnpm verify && pnpm build && THREAD_SPOOL_SSR_NODE=/tmp/thread-spool-node22/node_modules/node-linux-x64/bin/node pnpm verify:consumer
```

- 12 test files / 67 tests passed, followed by source/config TypeScript and ESLint.
  This source-suite run emitted `TimeoutOverflowWarning` for long expiry timers
  (about 6.06 billion milliseconds). The expiry-timer implementation is unchanged
  by this migration; the warnings were not suppressed and tests still passed.
- tsdown rebuilt exactly three files with unchanged sizes:
  ESM 86,864 bytes, declarations 10,517 bytes, CSS 17,083 bytes.
- Six-file / 40,340-byte pnpm archive passed publint, attw ESM, isolated NodeNext
  and bundler compilation with library checking, and loading/seeded SSR on Node
  22.0.0 and 24.21.0. Publint offered only the existing missing-license-metadata
  suggestion. The attw ESM profile intentionally excludes CJS and node10 checks.
- Production build transformed 72 modules and emitted 350.76 kB JS / 20.93 kB CSS
  including the host fixture. CSS mappings, keyframes, theme inputs and peer
  audits passed. The final production asset hashes matched the browser-tested
  build (`consumer-NO6Htwks.js`, `consumer-BseY4m5p.css`).
- Documentation frontmatter passed `docs/schema.json` validation, relative
  Markdown file links resolved, script syntax checks and `git diff --check`
  passed. Obsolete candidate directories and temporary failed/baseline consumers
  were removed. The final browser-reviewed consumer remains available locally.

All four phases are complete. No publishing or package-extraction Phase 7 work
was performed. The separate source-fallback rendering discrepancy remained
documented without changing its behavior (resolved on 2026-10-23; see the
[workspace-consumer execution record](../workspace-consumer/execution.md)).

## Review follow-up — 2026-10-23

An independent review identified small harness gaps after acceptance:

- Canonicalized the temporary root before constructing consumer paths, so
  symlinked temporary directories do not cause false isolation failures.
- Replaced substring CSS-to-JS checks with parsed, exact string tokens and a
  reverse JS-to-CSS check. CSS Modules now explicitly uses
  `thread_spool_[hash]_[local]` as a private naming pattern, allowing the checker
  to identify mappings even when an entire module's CSS disappears. The
  animation-only `pulse` export is checked as a keyframe; `loadingEntry` still
  requires both its selector and keyframe. Public hooks and styling are unchanged.
- Expanded runtime auditing to re-exports, literal dynamic imports and `.mjs`
  chunks, required ESM syntax, and broadened rejection of UMD filenames.
- Restored the development-only Devtools guard in the playground, made SSR
  prefetch assertions order-independent while preserving exact call counts and
  the no-render-fetch check, and documented browser-only CSS declarations.
- Retained strict declaration checking and Node 24.x as the documented
  development baseline. Compatible engine ranges alone do not expand the
  verified development matrix; the baseline wording is now explicit.

Verification passed: `pnpm verify && pnpm build` (67/67 tests, types and ESLint),
then the full packed harness with `TMPDIR` deliberately pointing through a
symlink and both Node SSR runtimes. Production playground output excluded the
Devtools panel. Negative probes rejected a missing selector, a missing whole
module, a missing `loadingEntry` selector with its keyframe retained, and a
substring-only JS match. Parsed CSS matched the accepted stylesheet after
normalizing private identifiers and source locations.

The namespace changes only private generated names. Updated exact sizes are
87,848 bytes JS (20,195 gzip), 18,639 bytes CSS (3,301 gzip), and unchanged 10,517
bytes declarations (2,993 gzip). The six-file archive is 40,472 bytes. Production
consumer assets are `consumer-BfsiNVjR.js` and `consumer-Dtz0h8CB.css`.
