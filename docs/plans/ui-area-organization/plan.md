---
title: UI Area Organization and CSS Module Consolidation
type: plan
initiative: ui-area-organization
status: completed
active_phase: null
total_phases: 3
---

# UI area organization and CSS module consolidation

## Outcome and scope

Group related presentation components and their CSS Modules by UI responsibility.
Consolidate the baseline 17 modules into deliberately owned area and subarea
modules, with short local names and a static CSS build. A folder represents a
coherent responsibility, not an individual JSX element or a mechanically assigned
file category. Module count is an outcome of ownership, not an acceptance target.

This separate initiative arose from the [Phase 6 CSS Modules authoring follow-up](../package-extraction/phase-06-styling-contract-migration.md#css-modules-authoring-follow-up--2026-10-22).
That migration is implemented; execution of this organization initiative started
on 2026-10-22. See the [execution record](execution.md) for the complete ownership
inventory, baseline capture, implementation and verification. The user completed
the remaining reduced-motion browser check on 2026-10-22. Its manual acceptance
is recorded separately for this initiative and Phase 6; this initiative adds no
phase to the package-extraction roadmap.

The [styling contract](../../architecture/target-library.md#styling-contract)
and [integration contract](../../architecture/integration-contract.md) remain
controlling. During Phase 1, update their affected living source-organization
language and developer guidance to reflect the agreed grouping. Preserve Phase 6's
delivered structure and historical evidence; update its follow-up cross-reference
as execution progresses. Phase 1 aligned the living architecture with this target.

Preserve appearance, DOM semantics, adapter behavior, provider ordering, session
handling, root-owned portals, accessibility references, motion lifecycles, and
backend content-sanitization ownership. Keep the five public class hooks, six
public theme inputs, replacement-component props, package exports, and single
published stylesheet. Do not introduce runtime styling, CSS-in-JS, a styling
framework, new dependencies, a redesign, or client/domain refactoring.

## Target structure

```text
src/react/
  ThreadSpool.tsx                 # public assembly, providers, discussion state
  ui/
    discussion/
      DiscussionView.tsx         # root, heading, collapse, boundary presentation
      discussion.module.css
    comments/
      CommentList.tsx
      CommentLoading.tsx
      comments.module.css        # list, empty/refresh states, loading/skeletons
      card/
        CommentCard.tsx
        DefaultAvatar.tsx
        DefaultCommentContent.tsx
        card.module.css          # identity, avatar, content layout, actions
        prose.module.css         # rendered comment HTML typography
      thread/
        CommentThread.tsx
        CommentReplies.tsx
        ThreadLines.tsx
        thread.module.css        # indentation, branches and reply controls
    forms/
      CommentForm.tsx
      CommentFormInput.tsx
      CommentEditForm.tsx
      CommentInlineReplyForm.tsx
      DefaultSignInPrompt.tsx
      forms.module.css
    navigation/
      CommentNav.tsx
      navigation.module.css
    feedback/
      ErrorMessage.tsx
      StatusMessage.tsx
      feedback.module.css
    primitives/
      SlideExpand.tsx
      InfoButton.tsx
      Throbber.tsx
      primitives.module.css
      icons/
        ...existing icon files
    styles/
      layers.css
      theme.css
      base.css
      motion.css                 # existing global link/button transitions only
    styles.css                   # existing global stylesheet entry
    context/
      PresentationContext.tsx
    utils/
      classNames.ts
      layout.ts
      motion.ts
    types.ts
```

Keep explicit file imports. Do not add area barrel files or preserve old internal
paths through forwarding modules. Public package exports continue to refer to
`src/react/ThreadSpool.tsx` and the existing presentation types.

## Ownership decisions

Use subfolders only for substantial responsibilities. Comments has enough distinct
structure to justify `card/` and `thread/`; keep list/loading together at its root.
Forms, navigation, feedback, discussion and primitives remain flat, except for the
existing icon collection under `primitives/icons/`. Do not introduce a `loading/`
folder or a folder per primitive without a concrete navigation or ownership need.


| Area | Owns | Reason and boundary |
| --- | --- | --- |
| Discussion | Root presentation, heading/tools layout, whole-discussion collapse, error boundary display and its existing reset callback | Gives root styles a nearby UI owner without moving the public entry or session/data orchestration. |
| Comments | List, cards, identity/avatar, nested replies, SVG branches, empty/refresh presentation, comment loading/skeletons | These share comment layout and geometry. Skeletons should evolve with avatars and indentation, not depend on another area's private styles. |
| Comment cards | Card layout, identity/avatar, metadata/actions and default content component | Owned by `comments/card/` and `card.module.css`; base avatar and fallback styles remain together. |
| Comment threads | Thread list items, replies, SVG branches and collapse/load-more controls | Owned by `comments/thread/` and `thread.module.css`; keeps branch geometry and its parent reply selectors local to one module. |
| Comment prose | `DefaultCommentContent` and semantic HTML typography | Kept in `comments/card/` with its own prose module because rendered HTML has a distinct selector vocabulary, scrolling/wrapping behavior, and trust boundary. |
| Forms | Create/edit/reply fields, counts, identities, actions, sign-in prompt | The three forms share one vocabulary; sign-in belongs to the composing entry area. Mutation policy and hooks remain in the client layer. |
| Navigation | Sort selection, pagination, navigation scrolling affordances | A bounded presentation component used by the comment list; does not own query state. |
| Feedback | Generic inline status and block error/retry presentation | Used by both comments and forms, so it must not depend on either area's components or CSS. |
| Primitives | Collapse wrapper, information tooltip, spinner, icons, shared icon controls and visually hidden helper | Reused by multiple areas. Owns its own interactions and motion; contains no comments or form-specific selectors. |
| Global styles | Layer order, root-local tokens, scoped baseline, shared control transitions | Cross-instance styling contract and broad baseline rather than a home for arbitrary feature rules. |

### Specific component decisions

- Extract only the existing `ThreadSpoolView` responsibility into
  `DiscussionView`, with discussion content passed as `children`. Move its
  current collapse state, root registration, heading ID, boundary reset wiring and
  visual wrappers together. The existing reset refetch callback lives behind
  the client hook `useDiscussionReset`, preserving the architecture prohibition
  on React Query imports in UI areas. This internal extraction leaves reset
  behavior unchanged. Keep `ThreadSpoolInner`, reply batching, action
  providers, page/sort state, and self-contained/external-provider assembly in
  `src/react/ThreadSpool.tsx`. Preserve the nesting of providers, error boundary,
  and collapse content.
- Split `PresentationDefaults.tsx` into its three named defaults. Keep each
  default's current rendering and supplied-class forwarding behavior. Keep
  base-avatar and fallback rules together in the card module so their
  precedence does not depend on module import order.
- Keep `CommentLoading` beside `CommentList`, with loading/skeleton rules in
  `comments.module.css`: its skeletons are structural counterparts of comment
  cards and reply indentation. Share geometry through existing numeric sources
  and root tokens, not imports of card/thread styles.
- Keep `InfoButton` in primitives: it owns Floating UI interactions and portal
  behavior, and is not a status/error message. Do not generalize it into a new
  tooltip API during this move.
- Keep `SlideExpand` in primitives, not discussion: forms, status messages and
  comment content also use it. Its CSS and lifecycle timing stay together.
- Keep existing icon names and APIs; move them together under primitives.
- Retain `utils/layout.ts` and `utils/motion.ts` as named shared numeric sources.
  Root custom-property injection and SVG/lifecycle consumers continue to use
  those values. Do not duplicate numeric geometry or timing inside area CSS.

## Dependencies and style access

The intended presentation dependencies are:

```text
ThreadSpool assembly -> discussion + forms + comments
comments            -> forms + navigation + feedback + primitives
forms               -> feedback + primitives
navigation          -> primitives
feedback            -> primitives
discussion          -> feedback + primitives
primitives          -> presentation context/types/utils, external UI dependencies
```

All areas can consume the existing client hooks/contexts and core types under
the existing architecture boundaries. Those layers must not import UI areas.
Sibling UI dependencies are explicit; there must be no forms-to-comments or
feedback-to-forms dependency. The discussion view receives children instead of
importing the complete comment/form assembly.

Each area or subarea imports its own CSS module. Card components may also import
prose styles. Within comments, the list assembles threads, threads render cards,
and replies reuse the root-level loading component. `CommentLoading` must not
import list, card or thread components or their CSS, so this reuse does not form
a cycle. Card components must not import `CommentThread` or `CommentReplies`.
There is one explicit leaf dependency: `CommentCard` already renders
`ParentThreadLine`, so it may import `thread/ThreadLines.tsx`. That drawing module
owns its thread CSS import and depends only on primitives, shared geometry and
class helpers; it must not import cards, replies or list orchestration. This
preserves current behavior without introducing a card/thread import cycle or
passing new geometry props through the component tree.
Only the explicitly shared primitives module may be imported for shared
icon-control/visually-hidden classes outside its area. Other cross-area reuse
uses components or root tokens rather than importing another area's private CSS.
Do not add a generic `common`, `misc`, or utility-class library.

## CSS consolidation rules

1. Map every existing class, state rule, keyframe, media rule, and use site before
   merging. Distinct classes called `.header`, `.content`, `.avatar`, `.loading`,
   or `.collapsed` in separate modules become the same class if copied unchanged
   into one module. Rename collisions by their role, for example `cardHeader`,
   `skeletonHeader`, `collapsedReplies`, and `collapsedBranch`.
2. Prefer short role names within an area over package prefixes or component
   filename prefixes. Use a single imported `styles` object per ordinary area
   module; use an explicit `proseStyles` alias for the additional card prose module.
3. Keep list/empty/refresh/loading sections in the comments module, card/identity/
   actions in the card module, replies/lines in the thread module, fields/identity/
   counts/actions/sign-in in forms, and statuses/block errors in feedback. Keep
   state selectors adjacent to base rules, one declaration per line, and nesting
   shallow.
4. Keep motion with its owner: highlights in card, skeleton animations in comments;
   expansion/spinner/icon motion in primitives. Preserve reduced-motion rules,
   timing variables, and lifecycle code. The existing global `motion.css` remains
   limited to link/button transitions; do not centralize feature motion there.
5. Preserve declaration precedence deliberately. Audit combined classes on the
   same node, including avatar/fallback, skeleton shape/avatar, branch variants,
   and inline error/status. Do not alphabetize rules or assume concatenating
   source files preserves the cascade. Keep semantically distinct rules separate
   even when their default values match.
6. Every module imports shared layer order and stays in
   `thread-spool.components`, scoped to `:where(:global(.thread-spool-root))`.
   Preserve zero-specificity treatment of the root itself. Keep public hooks
   alongside module/host classes. In the merged thread module, use the local
   reply class for branch selectors rather than relying on a public hook to join
   formerly separate modules, preserving the existing selector weight.
7. Keep prose rules scoped to the forwarded prose class and owning root. Preserve
   content selection and HTML rendering exactly; no sanitization changes.

## Execution readiness

The grouping, target owners, public contracts, dependency exceptions and
verification gates are specified. No further product or styling-library decision
was required to begin Phase 1. The class-collision inventory and baseline capture
are recorded in the [execution record](execution.md). Phase 1 is complete;
Phase 2 is complete, including all areas and the discussion extraction. Phase 3
code/package and ordinary browser verification passed; the user’s manual
reduced-motion browser acceptance closes the final gate. All three phases are
complete. Exact evidence and its source are recorded in the execution record.

## Execution sequence

### Phase 1: Reconcile documents and inventory

- Update the living target architecture and DEVELOPMENT authoring guidance to
  describe grouped modules and their exceptions. Update Phase 6's separate-plan
  reference/status as needed, preserving its delivered layout and checkpoint
  evidence rather than rewriting history to match the new target.
- Capture the current module/class map and imports across source, tests,
  playground, consumer, scripts and active docs; distinguish historical source
  references from live imports.
- Record a collision/rename map and the existing critical selector precedence.
- Capture the consumer fixture at default and narrow widths, in both themes,
  including guest avatars, prose, thread branches, tooltip and feedback states.
- Preserve the current working tree, including unrelated milestone work. Do not
  reset or replace it with a clean checkout.

Exit: every current component and stylesheet rule has a target owner, with public
contracts unchanged and source-organization documentation aligned.

### Phase 2: Move and consolidate in dependency order

- Establish primitives and feedback first, updating their consumers and tests.
- Move forms and navigation into their areas. Relocate the sign-in default and
  consolidate shared form styles without altering submission or session logic.
- Move comments and its defaults into the list/loading root, card subarea and
  thread subarea. Consolidate their styles using the collision map. Relocate prose
  beside its content owner in `comments/card/`. Keep loading independent of the
  card and thread modules.
- Extract the discussion view last, leaving public assembly and client providers
  in the existing entry. Remove the root-level `ThreadSpool.module.css`.
- Update direct imports, relative CSS layer imports and private-module assertions
  in tests. Preserve tests of stable public hooks and override props. Do not add
  tests that merely assert the proposed folder names.
- Remove obsolete internal files after their consumers move; avoid compatibility
  re-exports. Search for old paths and explain intentionally retained historical
  documentation references.

Exit: deliberately owned area/subarea modules; no orphaned imports, duplicated
selectors from accidental collisions, or feature CSS in the global stylesheet
directory. Do not split or combine files merely to meet a module-count target.

### Phase 3: Verify behavior, cascade and package delivery

Run the [verified development commands](../../../DEVELOPMENT.md) in order:

```sh
pnpm verify
pnpm build
pnpm verify:consumer
```

Wait for build/declaration finalization before consumer verification. Verify the
single exported stylesheet includes all modules and has no unresolved local/global
escapes, private global class names or CSS imports in declarations. Consumers
must continue to need no CSS Modules configuration.

Use the built-package consumer to check:

- Default and night themes side by side, plus host class and Avatar overrides.
- 320px, 390px and fluid containers: long names, actions and multi-digit pagination.
- Open, collapsed, last and non-last reply branches and skeleton alignment.
- Create/edit/inline-reply forms, sign-in prompt, focus, disabled/loading, validation,
  success, block error/retry, and cached refresh presentation.
- Semantic prose, long links, scrolling code blocks and unchanged body selection.
- Root-owned tooltips outside clipped content, including dismissal on collapse.
- Reduced-motion behavior, including static spinner, skeletons, highlights,
  collapse and navigation scrolling, with lifecycle timing preserved.
- Existing SSR/import safety and independently scoped IDs/themes/portals.

Check edited documentation frontmatter and relative Markdown links. Record exact
command results and browser observations. Fix regressions within this scope;
leave the intended later redesign and unrelated Phase 6 acceptance work separate.

## Completion criteria

- Components and modules are colocated by area, with the ownership above.
- The public stylesheet entry and build remain static, with no new dependencies.
- All 17 existing modules are accounted for in the target area/subarea modules;
  removed paths have no live references and necessary local-class renames are
  explicit. There is no fixed target number of modules.
- Public hooks, tokens, override forwarding and layer precedence still work.
- No new reverse UI dependencies or imports of private sibling-area styles.
- Required checks pass and browser comparison finds no unintended visual or
  interaction changes caused by consolidation.
- Architecture, active plan and authoring documentation describe the final layout.

## Supporting examples

These sources support grouping by component family rather than prescribing this
repository's exact folders:

- [Primer ActionList](https://github.com/primer/react/tree/main/packages/react/src/ActionList):
  List and Item share ActionList.module.css, with separate modules for some parts.
- [Mantine InputWrapper](https://github.com/mantinedev/mantine/blob/master/packages/%40mantine/core/src/components/Input/InputWrapper/InputWrapper.tsx)
  and [InputLabel](https://github.com/mantinedev/mantine/blob/master/packages/%40mantine/core/src/components/Input/InputLabel/InputLabel.tsx):
  related components import their parent input family's CSS module.
- [Primer CSS authoring guidance](https://github.com/primer/react/blob/main/contributor-docs/authoring-css.md):
  local naming, variants, variables and low-specificity selectors.
