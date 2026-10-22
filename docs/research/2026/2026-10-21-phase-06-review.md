---
title: Phase 6 Brief Revision
type: research
date: "2026-10-21"
status: active
context: Working-tree review of the Phase 6 styling brief; preserves the original
  proposed replacements and records their agreed disposition after discussion.
---

# Phase 6 Brief Revision

## Agreed disposition

The user accepted the discussion's adjustments to this review on 2026-10-21.
The [Phase 6 brief](../../plans/package-extraction/phase-06-styling-contract-migration.md)
now incorporates that outcome. The original review and twelve proposed
replacements below remain as review history, not an instruction to apply every
replacement verbatim. The brief and architecture contract govern implementation.

| Original proposal | Agreed treatment |
|---|---|
| 1, 7, 8, 11: missing artifacts and declaration aliases | Require CSS and declaration output, resolve internal aliases, and type-check a separate consumer through public package exports with library checking enabled. Declaration tooling remains an implementation choice. |
| 2: success and dark variants | Record teal-to-accent success feedback as intentional and remove old dark utility variants; themes use root inputs. |
| 3: provider and portal placement | Clarify provider placement and owning-root portals. Ref creation during render is valid; DOM creation/access must remain SSR-safe. Wait for an unavailable root rather than accidentally falling back to the body. |
| 4: form class and replacement scopes | Keep `classNames.form` on actual forms. Keep `Avatar` scoped to comment authors: a `ThreadSpoolViewer` has no author identity. Clarify that content and sign-in overrides own their complete visual elements. |
| 5, 6: responsive inventory and breakpoint gate | Inventory responsive behavior by purpose, including scroll offsets. Require narrow/wide adaptation; fluid layout or container rules may satisfy it without a discrete breakpoint. |
| 7, 10: standalone verification | Use a separate HTML entry consuming built package artifacts without Tailwind or shared playground CSS. Vite is sufficient; static import maps and a duplicated static mock adapter are optional. Retain this consumer as the final standalone fixture. |
| 7: prose coverage | Seed class-free semantic HTML in `body.rendered` and remove presentation classes from existing mock output. No expansion of the mock Markdown parser is required. |
| 9, 12: fixture cleanup | Remove stale config keys and audit their absence along with obsolete host tokens and utility dependencies. |

An additional implementation requirement follows from rendering two instances:
make form/control/message IDs SSR-stable and instance-safe, update label and
ARIA references, and verify associations for create/edit/reply forms. Review the
heading ID and any navigation/selectors relying on fixed IDs in the same pass.

This is a documentation reconciliation. No styling milestone is marked complete,
and the original replacement-text checks below are superseded by schema, relative
link/anchor, whitespace, and agreement checks on the edited documents.

## Original review context

`docs/plans/package-extraction/phase-06-styling-contract-migration.md` was reviewed
against the working tree (2026-10-21; verification: `tsc`, `vitest`, `vite build`,
direct file reads). The brief is sound and consistent with
`docs/architecture/target-library.md` and `integration-contract.md`, but ten
defects were found: three would block the milestone 2 gate (the build emits
neither `dist/style.css` nor `dist/index.d.ts` and the brief names only one fix;
all responsive behavior is `sm:`-based and dies with Tailwind; the "Tailwind-free
playground mode" has no clean mechanism and cannot verify the built
artifacts), three leave unguided implementer
decisions (the stale config keys are live compiling code with no mechanical
guard on removal; mock markdown cannot prove half the Prose acceptance row;
customization wiring is under-specified at provider placement, portal SSR
safety, merge sites, and override scopes), and four are minor (teal→accent
success change, dead `dark:` variants, dead `--color-*` host tokens, `sm:`
scroll-offset inventory). The original proposals below describe how the review
suggested closing those findings; the agreed disposition above supersedes them.
Docs-only; no code, build, or test changes.

## Original proposed replacements

The following instructions, replacement texts, verification procedure, and
assumptions are retained as the original proposal. Use the agreed disposition
above and the current brief for implementation; do not execute this historical
replacement procedure.

All edits are to one file:
`docs/plans/package-extraction/phase-06-styling-contract-migration.md`.
Frontmatter (lines 1–9) is untouched. The document is wrapped at ~78 columns;
keep that. New file references are code spans, never relative Markdown links
(CI runs lychee on `docs/**/*.md`; code spans are not checked). Each edit below
gives verbatim current text (the anchor — if line numbers drifted, locate by
this text) and verbatim replacement text.

### 1. Starting point — state both missing artifacts (line ~28)

Current:
```
`src/react/ui/styles.css` is empty and unreferenced. Layout and state styling live
in utility strings; the playground's CDN and host prose rules supply presentation.
The existing `./style.css` export has no matching build artifact. These are useful
discovery facts, not a specification to reproduce declaration by declaration.
```
Replace with:
```
`src/react/ui/styles.css` is empty and unreferenced. Layout and state styling live
in utility strings; the playground's CDN and host prose rules supply presentation.
Neither published artifact exists yet: `pnpm build` runs `tsc -b` with `noEmit`
and a Vite library build without `build.lib.cssFileName` or a declaration step, so
`dist/` holds only the JS bundles while `package.json` exports reference
`./dist/style.css` and `./dist/index.d.ts`. These are useful discovery facts, not
a specification to reproduce declaration by declaration.
```

### 2. Theme section — record success and dark-variant decisions (line ~97)

Current:
```
Success may use accent with explicit success text; it needs no new public color
input in this phase. Do not preserve isolated teal/dark/neutral utility palettes.
```
Replace with:
```
Success may use accent with explicit success text; it needs no new public color
input in this phase. Do not preserve isolated teal/dark/neutral utility palettes.
Success currently renders teal (`StatusMessage.tsx`); record that move as an
intentional change. Dead `dark:` variants in package markup are removed, not
ported: the package has no dark-mode mechanism.
```

### 3. Customization contract — provider and portal wiring (line ~172)

Current:
```
`ThreadSpoolProps` receives optional `classNames` and `components`; export their
five associated types from `src/index.ts`. A presentation customization provider
wraps the view in both direct and external-`ThreadSpoolProvider` modes and holds
the stable portal-root ref. Its hook provides empty customization and a null-root
ref for isolated subtree rendering. Do not pass presentation props to the client
provider or add them to `ThreadSpoolConfig`.
```
Replace with:
```
`ThreadSpoolProps` receives optional `classNames` and `components`; export their
five associated types from `src/index.ts`. A presentation customization provider
wraps the view in both direct and external-`ThreadSpoolProvider` modes and holds
the stable portal-root ref. In self-contained mode it sits inside
`ThreadSpoolProvider`; when the host supplies the provider externally, the
`ThreadSpool` default export wraps the view itself, because the client provider
cannot hold presentation state. The portal-root ref materializes in a client
effect or lazily on first open — never during render or module evaluation — and
is passed to `FloatingPortal` through its `root` prop so the tooltip renders
inside the owning root. Its hook provides empty customization and a null-root
ref for isolated subtree rendering. Do not pass presentation props to the client
provider or add them to `ThreadSpoolConfig`.
```

### 4. Customization contract — exact merge sites and override scopes (line ~179)

Current:
```
Merge custom classes with package classes on the outer section, every comment
card, every actual create/edit/inline-reply form, and every nested reply `li`.
Omit absent class values. Component overrides receive the package class and the
full relevant data/callback. Default avatar rendering preserves lazy images and
anonymous fallback. Default content preserves
`comment.body.rendered?.value ?? comment.body.source.value` and the existing HTML
trust boundary. The sign-in prompt retains the existing `!viewer && onSignIn`
condition and invokes the host callback. Override components own forwarding the
provided class and implementing their replacement presentation.
```
Replace with:
```
Merge custom classes with package classes on the `ThreadSpoolView` outer
`<section>`, the `CommentCard` root element, each form's outermost wrapper (the
`CommentForm` wrapper div that also contains the sign-in box, plus the edit and
inline-reply `<form>` elements), and every reply `<li>` in `CommentReplies`.
Omit absent class values. Component overrides receive the package class and the
full relevant data/callback. Default avatar rendering preserves lazy images and
anonymous fallback. Default content preserves
`comment.body.rendered?.value ?? comment.body.source.value` and the existing HTML
trust boundary. The sign-in prompt retains the existing `!viewer && onSignIn`
condition and invokes the host callback. `Avatar` replaces both package avatar
sites: the comment header image (guest authors have no `avatarUrl`, so the
override supplies its own fallback) and the create form's signed-in viewer image.
`CommentContent` replaces the comment body wrapper including its
`.thread-spool-prose` class. `SignInPrompt` replaces the entire dashed sign-in
box, not just the button. Override components own forwarding the provided class
and implementing their replacement presentation.
```

### 5. Milestone 1 body — `sm:` inventory and breakpoint declaration (line ~193)

Current:
```
Inventory meaningful UI parts, repeated patterns, current responsive behavior,
states, and layout dependencies. Update this brief with a compact value/role table
for spacing, type, motion, and geometry, the selected breakpoint rationale, and
intentional visual changes. Confirm CSS file ownership, cascade, override examples,
and portal placement against the architecture contract. Avoid a class-by-class
translation checklist as the design deliverable.
```
Replace with:
```
Inventory meaningful UI parts, repeated patterns, current responsive behavior,
states, and layout dependencies. All current responsive behavior in the package is
a Tailwind `sm:` variant at the 640px baseline, so the inventory lists each `sm:`
usage with a keep/drop decision; removing the CDN removes all of them. Update this
brief with a compact value/role table for spacing, type, motion, and geometry,
the selected breakpoint (or container-based rule) with rationale, and intentional
visual changes. Confirm CSS file ownership, cascade, override examples, and portal
placement against the architecture contract. Avoid a class-by-class translation
checklist as the design deliverable.
```

### 6. Milestone 1 gate — real breakpoint transition required (line ~200)

Current:
```
Completion gate: every area in the visual specification has an implementation
direction; geometry has one explicit source of truth; supported customization and
private implementation boundaries are clear. This documentation revision establishes
the approach; it does not mark the detailed design milestone complete.
```
Replace with:
```
Completion gate: every area in the visual specification has an implementation
direction; the slice includes at least one real breakpoint transition; geometry has
one explicit source of truth; supported customization and private implementation
boundaries are clear. This documentation revision establishes the approach; it
does not mark the detailed design milestone complete.
```

### 7. Milestone 2 — build fix, mock coverage, standalone verification (line ~210)

Current:
```
Remove Tailwind from the slice's markup. Add a playground mode that renders the
slice with no Tailwind CDN and no host rules targeting package internals; existing
unconverted views are not completion evidence. Import package CSS from
`src/react/ThreadSpool.tsx`, configure Vite's library CSS filename as `style`, and
verify the exported artifact. Temporary fixture scaffolding must have a removal
step in milestone 3; avoid temporary production theme mechanisms.
```
Replace with:
```
Remove Tailwind from the slice's markup. Import package CSS from
`src/react/ThreadSpool.tsx` and make `pnpm build` emit both declared artifacts:
set `build.lib.cssFileName` to `style` in `vite.config.ts` and emit declarations
(entry `src/index.ts`) into `dist/`. Emitted declarations must contain no `@/`
specifier: `src/` imports through the `@/*` alias and `tsc` preserves module
specifiers in output, so the emit needs an explicit alias rewrite —
`vite-plugin-dts` if its output passes the artifact check, a dedicated
`tsconfig.build.json` (`emitDeclarationOnly`, `outDir: dist`) run through
`tsc-alias`, or converting the entry-reachable `@/` imports to relative paths.
Judge the mechanism by the artifact check in verification step 2, not by tool
assumptions. Temporary fixture scaffolding must have a removal step in milestone
3; avoid temporary production theme mechanisms.

Before prose verification, extend the mock adapter's `markdownToHtml` to emit
lists, blockquotes, and fenced code blocks without presentation classes (remove
the existing `class` attributes on `p`, `code`, and `a`), and add seeded comments
containing a list, a blockquote, a fenced code block, and a long unbroken URL so
every item in the Prose acceptance row is testable in mock mode.

Verify the slice standalone through the built artifacts: a minimal static consumer
page with no Tailwind and no host rules targeting package internals, importing
`dist/thread-spool.js` and `dist/style.css` against the seeded mock comments. The
page resolves the ESM artifact's externalized `react`/`react-dom` bare specifiers
(e.g. an import map) and carries the mock in statically loadable form; the
TypeScript playground adapter cannot be imported as a static asset. Existing
unconverted views are not completion evidence.
```

### 8. Milestone 2 gate — named artifacts and standalone page (line ~226)

Current:
```
Completion gate: focused customization, SSR, root, and comment-card tests pass;
`pnpm build` emits non-empty `dist/style.css` and public declarations; browser
inspection proves the slice's responsive layout, focus, prose, replies, tooltip,
reduced motion, two themes, and ordinary host overrides. Record visual findings
and adjust the system before extending it.
```
Replace with:
```
Completion gate: focused customization, SSR, root, and comment-card tests pass;
`pnpm build` emits non-empty `dist/style.css` and `dist/index.d.ts`; the standalone
consumer page renders the slice styled by `dist/style.css` alone; browser
inspection proves the slice's responsive layout, focus, prose, replies, tooltip,
reduced motion, two themes, and ordinary host overrides. Record visual findings
and adjust the system before extending it.
```

### 9. Milestone 3 — config-key removal with guard note (line ~239)

Current:
```
Remove the Tailwind CDN/config from `index.html`, leaving metadata and the Vite
entry. Give the playground shell its own `playground-*` classes. Remove host
`--color-*`, `.app-prose-comments`, and `.thread-line` rules. Make mock markdown
emit semantic HTML without presentation classes. Remove stale fixture config keys
`editWindowMinutes` and `adminUsernames` without introducing replacement behavior.
```
Replace with:
```
Remove the Tailwind CDN/config from `index.html`, leaving metadata and the Vite
entry. Give the playground shell its own `playground-*` classes. Remove host
`--color-*`, `.app-prose-comments`, and `.thread-line` rules. Remove
`editWindowMinutes` and `adminUsernames` from the fixture config in
`playground/App.tsx` without introducing replacement behavior; nothing reads
them, and no TypeScript check detects their presence (the `useMemo` call erases
the literal's excess-property freshness), so their removal is verified only by
the step-4 audit.
```
(The "make mock markdown emit semantic HTML" sentence is deleted because
edit 7 already does that work in milestone 2.)

### 10. Milestone 3 — standalone fixture scope (line ~245)

Current:
```
Use root theme inputs and an Avatar override to demonstrate customization. Retain
a default rendering case, two independently themed instances, and a normal host
class override so browser review can verify each supported mechanism. The host
stylesheet styles its shell and documented customization hooks only. Remove slice
scaffolding and retain useful fixture cases in the ordinary playground.
```
Replace with:
```
Use root theme inputs and an Avatar override to demonstrate customization. The
standalone consumer page introduced in milestone 2 is the parent plan's standalone
fixture: finish it here with a default rendering case, two independently themed
instances, and a normal host class override so browser review can verify each
supported mechanism. The host stylesheet styles its shell and documented
customization hooks only. Remove slice scaffolding and retain useful development
cases in the ordinary playground.
```

### 11. Verification — step 2 alias check (line ~264)

Current:
```
2. Run `pnpm build`. Check that `package.json.exports["./style.css"]` resolves to
   non-empty `dist/style.css`, that it includes all six public variables and five
   stable hooks, and that `dist/index.d.ts` exposes the new customization types
   and `ThreadSpoolProps` fields. Keep these as artifact checks, not brittle
   source-text unit tests.
```
Replace with:
```
2. Run `pnpm build`. Check that `package.json.exports["./style.css"]` resolves to
   non-empty `dist/style.css`, that it includes all six public variables and five
   stable hooks, that `dist/index.d.ts` exposes the new customization types and
   `ThreadSpoolProps` fields, and that no emitted declaration contains an `@/`
   specifier. Keep these as artifact checks, not brittle source-text unit tests.
```

### 12. Verification — step 4 audit list (line ~276)

Current:
```
4. Audit `src/react/`, `playground/`, and `index.html` for the CDN/config, old host
   tokens (`text-foreground`, `bg-background`, `bg-muted`, `text-accent`,
   `bg-accent`, `border-border`, `bg-border`, `text-error`, `border-error`),
   `app-prose-comments`, palette utilities, and structural utility strings found
   during discovery. Inspect remaining matches in context; require no styling
   dependency on them and no generic utility replica. Verify mock mode has no
   console/network errors or Tailwind request.
```
Replace with:
```
4. Audit `src/react/`, `playground/`, and `index.html` for the CDN/config, old host
   tokens (`text-foreground`, `bg-background`, `bg-muted`, `text-accent`,
   `bg-accent`, `border-border`, `bg-border`, `text-error`, `border-error`),
   stale fixture keys (`editWindowMinutes`, `adminUsernames`), host token
   variables (`--color-*`),
   `app-prose-comments`, palette utilities, and structural utility strings found
   during discovery. Inspect remaining matches in context; require no styling
   dependency on them and no generic utility replica. Verify mock mode has no
   console/network errors or Tailwind request.
```

## Critical files & anchors

- `docs/plans/package-extraction/phase-06-styling-contract-migration.md` — the
  only file edited; all twelve edits above are its content. (Snapshot tag `#6501`;
  line numbers are hints, reread before editing.)
- `local://phase-6-brief-review.md` — the supporting review (verified claims and
  evidence). Reference only; do not copy or link it from the repo.

## Verification

1. Reread the full file after editing; confirm all twelve replacement texts appear
   exactly once and each "Current" text is gone.
2. Frontmatter block (lines 1–9) byte-identical to before (fields unchanged, so
   it stays schema-valid per `docs/schema.md` phase-brief rules).
3. No new Markdown links: `grep -n '](' ` on the file returns exactly the four
   pre-existing links in the "Outcome and authority" section; three are
   `..`-relative and the `plan.md` link matches no `'](\.\.'` pattern.
4. Link check if the tool is available:
   `command -v lychee >/dev/null && lychee --no-progress 'docs/plans/package-extraction/phase-06-styling-contract-migration.md'`
   (skip silently if lychee is not installed; CI runs it on push).
5. Docs-only change: no build/test command is required; do not run `pnpm verify`.

## Assumptions & contingencies

- The user asked for the analysis; this plan applies its recommendations to the
  brief. If the brief should not be touched yet, take the plan via "Save and
  quit" — `local://phase-6-brief-review.md` is the standalone deliverable either
  way.
- If the brief was edited between planning and execution and an anchor's "Current"
  text no longer matches exactly: reread the surrounding section and apply the
  edit's intent (same replacement text) at the drifted location; do not drop an
  edit.
- Edit 7's declaration-emit instruction is a brief-level direction for the later
  phase 6 implementation, not something this plan executes. The mechanism is
  deliberately open (`vite-plugin-dts`, `tsconfig.build.json` plus `tsc-alias`,
  or relative imports) as long as the artifact gate finds no `@/` specifier in
  `dist/`; nothing new is installed by this plan.
