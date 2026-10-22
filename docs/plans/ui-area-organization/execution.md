---
title: UI Area Organization Execution Record
type: phase-brief
initiative: ui-area-organization
phase: 3
status: completed
depends_on:
  - plan.md
---

# Execution checkpoint — 2026-10-22

The [plan](plan.md) governs this work under the
[styling contract](../../architecture/target-library.md#styling-contract).
All three phases are complete; manual reduced-motion acceptance is recorded
at the end of this document. The first-slice
records below are retained as execution history. Existing uncommitted Phase 6 work
was preserved. `.agents/` was empty: no rules or local context file were present.

## Phase 1 inventory

All 17 baseline modules are mapped below. The target is relative to
`src/react/ui/`. Each row transfers every declaration and descendant/pseudo
selector in that source, including its state, keyframe and media rules. The
shared layer import and zero-specificity root scope remain on every module.
Class names below are baseline names, before the explicit collision map.

| Baseline source (relative to src/) | Target owner | Local classes | State / motion rules |
| --- | --- | --- | --- |
| `react/ThreadSpool.module.css` | `discussion/discussion.module.css` | `heading`, `headingRow`, `headingTools`, `root` | — |
| `react/ui/components/CommentCard.module.css` | `comments/card/card.module.css` | `authenticated`, `author`, `authorBadge`, `authorRow`, `badges`, `card`, `content`, `deleteAction`, `handle`, `header`, `identity`, `meta`, `providerIcon` | @media (prefers-reduced-motion: reduce), data-highlighted="true" |
| `react/ui/components/CommentList.module.css` | `comments/comments.module.css` | `empty`, `list`, `loading`, `refreshStatus` | — |
| `react/ui/components/CommentLoading.module.css` | `comments/comments.module.css` | `avatar`, `body`, `content`, `header`, `loading`, `meta`, `name`, `shape`, `skeleton`, `text` | @media (prefers-reduced-motion: reduce), @keyframes loadingEntry, @keyframes pulse, data-loading="true" |
| `react/ui/components/CommentNav.module.css` | `navigation/navigation.module.css` | `arrow`, `ellipsis`, `navigation`, `page`, `pages`, `pagination`, `sort` | aria-current="page", aria-pressed="true" |
| `react/ui/components/CommentReplies.module.css` | `comments/thread/thread.module.css` | `collapsed`, `loadMore`, `replies`, `reply`, `toggle` | — |
| `react/ui/components/CommentThread.module.css` | `comments/thread/thread.module.css` | `thread` | — |
| `react/ui/components/ErrorMessage.module.css` | `feedback/feedback.module.css` | `detail`, `error`, `retry`, `title` | — |
| `react/ui/components/InfoButton.module.css` | `primitives/primitives.module.css` | `tooltip` | — |
| `react/ui/components/PresentationDefaults.module.css` | `comments/card/card.module.css` | `avatar`, `avatarFallback` | — |
| `react/ui/components/SlideExpand.module.css` | `primitives/primitives.module.css` | `content`, `expand` | @media (prefers-reduced-motion: reduce), data-expanded="true" |
| `react/ui/components/StatusMessage.module.css` | `feedback/feedback.module.css` | `status` | data-status="error", data-status="success" |
| `react/ui/components/ThreadLines.module.css` | `comments/thread/thread.module.css` | `collapsed`, `line`, `parent` | — |
| `react/ui/components/Throbber.module.css` | `primitives/primitives.module.css` | `animated`, `static`, `throbber` | @media (prefers-reduced-motion: reduce) |
| `react/ui/styles/controls.module.css` | `primitives/primitives.module.css` | `chevron`, `icon`, `iconButton`, `visuallyHidden` | @media (prefers-reduced-motion: reduce), aria-expanded="true", data-open="true" |
| `react/ui/styles/forms.module.css` | `forms/forms.module.css` | `actions`, `count`, `field`, `form`, `label`, `name`, `region`, `signIn`, `viewer`, `viewerIdentity` | data-limit="true" |
| `react/ui/styles/prose.module.css` | `comments/card/prose.module.css` | `prose` | — |

Global `styles.css` and `styles/{layers,theme,base,motion}.css` keep their current
owners and rules. `utils/{layout,motion,classNames}.ts`, context and presentation
types stay shared. No domain, client, adapter or export changes are needed.

## Component and import inventory

- `ThreadSpool.tsx`: retain public assembly/providers/page/sort state; extract only
  its existing `ThreadSpoolView` into `discussion/DiscussionView.tsx` last.
- `components/{CommentList,CommentLoading}.tsx`: move to `comments/`.
- `components/CommentCard.tsx`: move to `comments/card/`. Split
  `PresentationDefaults.tsx` into `DefaultAvatar` and `DefaultCommentContent`
  there, and `DefaultSignInPrompt` in `forms/`, preserving rendering/class props.
- `components/{CommentThread,CommentReplies,ThreadLines}.tsx`: move to
  `comments/thread/`. Keep `ThreadLines` a leaf; cards may import its parent line.
- All four `components/form/` files move to `forms/`; mutation hooks stay client-owned.
- `components/CommentNav.tsx`: move to `navigation/`.
- `components/{ErrorMessage,StatusMessage}.tsx`: move to `feedback/`.
- `components/{SlideExpand,InfoButton,Throbber}.tsx` and all seven `icons/`
  files (including `IconProps.ts`) move to `primitives/`.

Source consumers are `ThreadSpool.tsx` and the existing UI component collection;
client/core layers do not import these components. Direct test consumers are
`comment-card`, `comment-nav`, `ssr` and `styling-contract`; only the styling
contract test imports private CSS classes (forms, avatar, expansion content).
Playground and consumer use the public entry. Scripts validate built artifacts,
not internal component paths. Searches covered source, tests, playground,
consumer, scripts, DEVELOPMENT and all docs.

Old paths in Phase 4 and the frozen September research describe historical
checkpoints. Phase 6's delivered-layout tree and module authoring evidence also
remain historical. The target architecture's older host-extraction examples are
historical source seams, not live imports. The architecture ownership section,
DEVELOPMENT and Phase 6 follow-up status now describe the new organization.
The integration contract needs no edit: it specifies no private source layout
and its public types/forwarding requirements are unchanged.

## Collision and precedence map

- Comments: retain list `.loading` (section spacing), rename loading component
  `.loading` to `.loadingEntry` (entry animation). Keep their combined classes
  when list renders loading. Other loading roles can retain their names; card
  `.header/.avatar/.content/.meta` belong to a separate module.
- Thread: replies `.collapsed` becomes `.collapsedReplies`; drawing `.collapsed`
  becomes `.collapsedBranch`. Preserve `.line`, `.parent` and the last-reply
  selector before the collapsed-branch rule. Replace the global reply ancestor
  with local `.reply` at the same specificity when consolidating.
- Card: keep base `.avatar` and `.avatarFallback` together, base first and fallback
  second, so secondary color/padding win. Preserve card highlight and reduced
  motion. Prose remains separate, imported as `proseStyles`.
- Skeleton: `.shape` precedes `.avatar` so the circular avatar overrides the shape
  radius. Preserve animation entry and pulse keyframes and reduced-motion rules.
- Primitives: no local class/keyframe collisions across controls, expansion,
  tooltip and spinner. Keep `.expand[data-expanded]` after `.expand`; preserve
  reduced-motion overrides for chevron/expansion/spinner. Outside this area,
  imports of the shared module are only for controls/visually-hidden helpers.
- Feedback: no collisions. Inline errors retain `.status[data-status="error"]`;
  block errors retain `.error/.title/.detail/.retry`. The inline variant must not
  acquire block border, margin or padding. Status lifecycle remains unchanged.
- Forms/navigation/discussion: no same-target class collisions. Preserve field
  focus ring, count limit, hover/disabled, page-current/sort-pressed states, and
  the zero-specificity root rule `&:where(.root)`.

## Baseline capture

`pnpm build` passed before edits (132 transformed modules, 61 declarations).
It emitted the existing warning about the missing `react/jsx-runtime` UMD global.
The isolated consumer ran at `http://127.0.0.1:5174/consumer.html`.
Full-page screenshots are retained in `/tmp/thread-spool-ui-baseline/browser/`:
`fluid.png`, `320.png`, `390-tooltip.png`, `390-feedback.png`.
These are local session evidence, not package assets. A source/CSS snapshot is
also retained in `/tmp/thread-spool-ui-baseline/` for declaration comparison.

Both themes were captured together at fluid/320/390px, including the default
guest fallback, host avatar override, semantic prose, long links, code scrolling,
open reply branches and pagination. The 390px capture includes the night root's
tooltip; failing a default read captures the block feedback and retry beside the
unaffected night discussion. The 320px image was inspected for avatar/branch
alignment, narrow name wrapping and contained prose. These baseline captures do
not close Phase 6's separate reduced-motion acceptance gate.

## Phase 2 first slice

Primitives and feedback are relocated with direct consumer/test imports updated.
Controls, expansion, tooltip and spinner CSS are consolidated into
`primitives/primitives.module.css`; block/inline feedback into
`feedback/feedback.module.css`. Obsolete files are removed without forwarders.
No local class renames are required in this slice. InfoButton and ErrorMessage
now each use one owning `styles` object. Rendering and effect bodies are preserved.

At the first-slice checkpoint, forms/navigation, comments/defaults/prose and
discussion extraction remained. Those moves are now complete; see the Phase 2
completion record below. The earlier verification below covers the first slice.

## First-slice verification

- `pnpm verify`: passed; 12 test files, 67 tests, TypeScript and ESLint passed.
- `pnpm build`: passed; 128 transformed modules and 61 finalized public-entry
  declarations. Existing `react/jsx-runtime` UMD-global warning remains; Vite
  also emitted a CSS plugin timing advisory. Neither failed the build.
- `pnpm verify:consumer`: passed after build/declaration finalization; public CSS,
  stable hooks, customization exports, alias-free declarations and strict
  consumer type checking passed.
- Mechanical comparison against the pre-move source snapshot confirmed every
  selector/declaration block is preserved in both merged modules, and all five
  moved component bodies are unchanged after normalizing import paths and the
  two consolidated CSS object references.
- The obsolete primitive/feedback component paths, icon directory paths and six
  removed stylesheet paths have zero references across source, tests,
  playground, consumer and scripts. Remaining old-path documentation references
  describe the historical checkpoints listed above.
- Edited architecture, Phase 6 brief, plan and execution record frontmatter
  validate against `docs/schema.json`; relative Markdown file targets resolve.

After rebuilding, the consumer server was restarted before comparison. The
320px full-page comparison showed unchanged avatar/branch alignment, name
wrapping, prose layout, controls and both theme scopes. At 390px, the night
information tooltip remained inside its own themed root and outside collapse
wrappers (computed foreground `rgb(226, 232, 240)`, background
`rgb(23, 32, 51)`). Collapsing that discussion dismissed the tooltip (zero
remaining tooltip elements). A rejected read displayed block feedback; Try again
restored comments. A rejected create displayed the inline alert
“Fixture rejected this mutation. Please try again.” with the draft retained.
Post-move captures are beside the baseline as `after-320.png`,
`after-390-tooltip.png`, `after-390-feedback.png` and
`after-inline-feedback.png`. This is focused regression evidence for this slice;
Phase 3 and Phase 6's separate reduced-motion gate remain open.


## Phase 2 completion

All target areas and explicit file imports are implemented. The original 17
modules are now nine deliberately owned modules: discussion, comments, card,
prose, thread, forms, navigation, feedback and primitives. No old internal
component directory or root `ThreadSpool.module.css` remains. Public exports,
stylesheet entry, hooks, theme inputs and replacement props are unchanged.

Forms and navigation moved first, followed by comment list/loading, cards and
threads. The three defaults were split into their planned owning areas. Forms
use a single `styles` object; cards use `styles` plus `proseStyles`. Avatar base
and fallback rules share the card module in that order. Loading stays independent
of card/thread styles. Thread drawing remains a leaf used by cards and replies.
The three recorded class renames are `loading` → `loadingEntry` for loading
animation, and `collapsed` → `collapsedReplies` / `collapsedBranch` in thread.
The branch parent selector now uses local `.reply` with the original specificity.

`DiscussionView` receives children and owns collapse, heading ID, root registration,
visual wrappers and error-boundary reset wiring. Provider/content nesting remains
unchanged. The former view imported React Query directly, conflicting with the
higher-authority architecture's UI/client boundary. Its exact refetch callback
and explanatory comment therefore moved behind internal `useDiscussionReset`
in the client layer. The view invokes this hook; no query behavior or public API
changed. Existing error-boundary retry tests cover the three query families and
single-click recovery. This is a narrow extraction required by that boundary.

Mechanical comparison against the pre-move snapshot confirmed all 11 ordinary
component bodies are preserved after normalizing the planned CSS object/class
renames. Every moved CSS selector/declaration block and both loading keyframes
are preserved after the recorded class changes. Remaining old paths in this
inventory, historical Phase 6 evidence, Phase 4 and frozen research intentionally
refer to earlier layouts. Source/tests/playground/consumer/scripts have no live
references to the removed paths.

The user requested that active reduced-motion browser acceptance remain pending.
Do not mark the initiative completed until its remaining acceptance criteria
are satisfied. This does not change Phase 6's separate gate or checkpoint status.


## Phase 3 verification checkpoint

The remaining code/package and normal-motion browser checks passed. Active
reduced-motion browser acceptance is the only outstanding gate, left pending
at the user's explicit request. The browser reports that preference as false;
its available controls support viewport sizing but no media emulation. Static
reduced-motion rules and the existing navigation timing tests are preserved;
these do not substitute for the active browser check. Phase 6 remains separate.

Command results after the full move:

- First `pnpm verify`: 66 passed, one failure waiting for the policy-dependent
  Delete button in `comment-card.test.tsx`; the initial async lookup expired
  during a heavily concurrent run (77.97s overall). The component body was
  mechanically unchanged. No test timeout or production behavior was changed.
- Rerun `pnpm verify`: passed, 12 files / 67 tests (34.40s), followed by successful
  TypeScript and ESLint. This includes SSR/import safety, both provider modes,
  override forwarding, instance-local accessibility references, root-owned
  portals, error-boundary refetch/recovery and reduced-motion navigation timing.
- `pnpm build`: passed, 128 transformed modules, 65 finalized alias-free
  declarations; CSS 19.54 kB / gzip 3.40 kB. The existing UMD
  `react/jsx-runtime` global-name warning remains.
- `pnpm verify:consumer`: passed after build completion, including CSS artifact,
  five hooks, six theme inputs, customization exports, no unresolved local/global
  escapes or source CSS imports in declarations, and strict consumer types.
- Area dependency/private-style audit passed; no React Query imports in UI
  areas, reverse area dependencies or private sibling CSS imports. The card's
  thread-line leaf dependency and the shared primitives module remain explicit.
- Moved component bodies, selector/declaration blocks and keyframes compare
  unchanged against the source snapshot after the three planned role renames.
  Public exports and the global stylesheet entry are unchanged.
- Edited documentation frontmatter and relative Markdown file targets validate;
  `git diff --check` passed.

The consumer server was restarted against the new build at
`http://127.0.0.1:5174/consumer.html`. Browser observations:

| Check | Observation |
| --- | --- |
| Fluid, 320px, 390px; both themes | Layout matches the captured baseline. At 320/390px each root's scroll width equals its width. Fluid width differs only by fractional-pixel rounding. |
| Prose and wrapping | Lists, quotes, inline code and long links retain their formatting. At 320px the 280px-wide code block has 2880px scroll content with `overflow-x: auto`, contained by its discussion. |
| Avatars and overrides | Default guest fallback retains padding/secondary color. Night Avatar and host comment/form/reply classes remain composed. |
| Thread branches | Open non-last branches follow reply height; last branches remain 33px. Parent line collapses replies to the View 5 replies control, reopening and loading more yields four reply rows. |
| Loading/skeletons | Initial loading text and delayed reply skeletons appear. Skeleton avatars remain 32px with 50% radius; pulse animation remains owned by comments. |
| Edit and focus | Edit textarea receives focus after the unchanged collapse delay; Save shows Updated! and renders the edited body. |
| Guest reply | Blank name shows Name cannot be empty. Supplying the name posts successfully and shows Posted!. |
| Create/loading/highlight | Slow create disables submit and shows the spinner. Successful create renders the new comment; fast create highlights the card with a 0.4s transition. |
| Feedback and refresh | Cached comments stay visible with Updating comments… during refresh. Rejected read shows the block retry state; retry restores comments. |
| Counts and pagination | Name/content limits render 50/50 and 2000/2000 with their limit colors and original aria-invalid semantics. Page 12 receives aria-current=page; empty discussion shows its existing prompt. |
| Sign-in/session | Disabling guest posting retains the sign-in prompt; Sign in updates the viewer identity/form. |
| Portals and collapse | Night tooltip remains inside its own root, outside collapse wrappers, with the night background rgb(23, 32, 51). Whole-discussion collapse dismisses it; expansion restores content. |
| IDs, references and console | IDs are unique; every label/description target remains within its root. No undefined classes or browser console errors. |

New full-page screenshots are local evidence in
`/tmp/thread-spool-ui-acceptance/`: `fluid.png`, `320.png`, `390.png`,
`collapsed-thread.png`, `edit.png`, `reply-validation.png`, `pending-create.png`,
`refresh.png`, `block-error.png`, `highlight.png`, `skeletons.png`,
`390-tooltip.png`, `page-12.png`, `empty.png`, and `count-limit.png`.
The viewport preview is `final.png`. Earlier captures remain preserved in the
baseline directory. No package assets or dependencies were added for evidence.


## Manual reduced-motion acceptance — 2026-10-22

After receiving the browser reduced-motion emulation instructions and the
consumer checklist, the user confirmed: “I checked it, everything happens
instantly.” This is recorded as the user's manual browser acceptance of the
reduced-motion check, closing the remaining gate. The earlier ordinary-motion
browser observations and automated lifecycle/navigation tests remain supporting
evidence. No new agent-driven reduced-motion run, trace, screenshot, or separate
per-component observation is claimed. No code or dependency changes were needed.

All three UI organization phases are complete. The same manual confirmation is
recorded separately in the [Phase 6 brief](../package-extraction/phase-06-styling-contract-migration.md#manual-reduced-motion-acceptance--2026-10-22)
for its own outstanding acceptance gate. Earlier pending statements above are
historical checkpoints superseded by this acceptance record.
