---
title: Phase 6 - Styling Architecture
type: phase-brief
initiative: package-extraction
phase: 6
status: completed
depends_on:
  - "phase-05-ssr-browser-service-hardening"
---

# Phase 6: Styling Architecture

## Outcome and authority

Build the styling structure a standalone comments library would have chosen
without Tailwind: a coherent visual vocabulary, clear ownership, shared component
styles, predictable customization, and complete package CSS. Tailwind removal is
a delivery requirement, not the organizing principle of the work.

The [target architecture](../../architecture/target-library.md#styling-contract)
governs styling and presentation boundaries. The
[integration contract](../../architecture/integration-contract.md) governs client
integration; the [parent plan](plan.md) governs phase scope and sequencing.
Follow [development commands](../../../DEVELOPMENT.md) for verification.

## Current status — 2026-10-22

**Implementation and phase acceptance complete.** The Tailwind removal,
package styling rollout, public customization contract, built consumer, and
subsequent CSS Modules migration have been implemented. Recorded verification
includes 67 tests, TypeScript, ESLint, package build, consumer artifact/type checks,
and ordinary browser checks. These are prior execution results, not new runs
performed during this documentation cleanup. The user subsequently completed
the remaining manual reduced-motion browser acceptance; see the
[acceptance record](#manual-reduced-motion-acceptance--2026-10-22) at the end.

| Work item | State | Record |
|---|---|---|
| Milestone 1: system specification | Complete | Inventory, visual vocabulary, geometry and customization decisions below. |
| Milestone 2: vertical slice | Implementation complete | Slice/source review and browser evidence below; manual reduced-motion acceptance recorded at the end. |
| Milestone 3: full rollout and standalone fixture | Implementation complete | Tailwind removed, all views migrated, and test/build/consumer gates passed. |
| CSS Modules authoring follow-up | Implemented and verified | Local classes, component-owned motion, static CSS extraction, and public artifact guards; details at the end of this brief. |
| Active reduced-motion browser acceptance | Accepted manually by the user | User browser check recorded in the acceptance section below; earlier automated and ordinary-motion checks remain supporting evidence. |
| Grouped UI areas and module consolidation | Completed in a separate initiative | [UI area organization plan](../ui-area-organization/plan.md). |

Frontmatter is now `status: completed` following the recorded user acceptance.
The organization initiative does not silently inherit this gate: its acceptance
and this phase’s acceptance are recorded separately. Live host integration
belongs to Phase 7 and was not exercised by the styling checkpoints.

The milestone sections preserve the original specification and chronological
checkpoints. Earlier plain-CSS filenames and artifact sizes describe those
checkpoints; the delivered authoring structure and later migration are recorded
separately. Earlier pause instructions are historical, not current execution
instructions.

## Starting point and scope

At the start of Phase 6, `src/react/ui/styles.css` was empty and unreferenced.
Layout and state styling lived in utility strings; the playground's CDN and host
prose rules supplied presentation. Neither `dist/style.css` nor `dist/index.d.ts`
existed. The build ran `tsc -b` with `noEmit`, then Vite without declaration
generation; package CSS was outside the library graph. Both files were already
advertised by `package.json`. These historical discovery facts explain the work;
the artifacts and package-owned styling are now delivered.

Preserve comment/API behavior, permissions, form behavior, accessibility semantics,
and the recognizable comment-thread interface. Allow deliberate improvements to
spacing, typography, responsive adaptation, and presentational wrappers. Record
visual changes against the specification below. Do not combine this phase with
data/model changes, new authentication flows, a generic design-system framework,
or an unrelated visual redesign. Preserve the backend sanitization boundary.

## Delivered structure and ownership

The CSS Modules follow-up delivered the structure below at its checkpoint.
The subsequent grouped-area reorganization is complete and recorded in the
[separate plan](../ui-area-organization/plan.md); this tree remains historical.

CSS Modules provide internal presentation while the global entry stays small:

```text
src/react/
  ThreadSpool.module.css     # discussion heading and root layout
  ui/
    styles.css               # global entry: theme, baseline, control motion
    styles/
      layers.css             # shared package layer order
      theme.css              # public inputs and private design values
      base.css               # scoped baseline and stable-hook sizing
      controls.module.css    # shared icon controls and accessible hidden text
      forms.module.css       # shared create/edit/reply vocabulary
      prose.module.css       # rendered comment-body typography
      motion.css             # shared control transitions
    components/
      CommentCard.module.css # component-owned parts, states, and motion
      ...                    # modules beside their owning components
```

Create/edit/reply forms share field, action, validation, and status styles; variants
express actual differences in purpose. Internal classes identify meaningful local
parts such as `.header`, `.meta`, and `.actions`; Vite generates scoped names.
Keep the five stable package hooks alongside module and consumer classes.
Avoid generic utility systems and arbitrary names for copied utility bundles.
Keep presentation contracts and context in the presentation layer; leave
`src/core/` and client state responsibilities unchanged.

Declare `thread-spool.theme`, `thread-spool.base`, and `thread-spool.components`
layers in that order in `styles/layers.css`. The global entry and every module
import that declaration to make precedence independent of module import order.
Global theme and baseline imports receive their layers at the entry; modules
explicitly wrap their rules in `thread-spool.components`. Scope module rules with
`:where(:global(.thread-spool-root))` and local classes; scope the root itself
without increasing its specificity unnecessarily. Host unlayered classes override
normal package declarations without `!important`; layered hosts place their
overrides after the package layers. Appending custom classes is composition,
not precedence control. Keep states and reduced-motion rules in their owning
modules, with one declaration per line and shallow nesting.

The baseline owns box sizing, inherited control typography/color, intentional
heading/list/control resets, and visible focus/disabled states. It must not reset
the host page or erase useful native behavior with blanket `all: unset`.

## Theme and layout decisions

Retain these public color inputs, with the current neutral/blue palette as the
starting default theme:

| Public input | Default |
|---|---|
| `--thread-spool-background` | `#ffffff` |
| `--thread-spool-foreground` | `#0f172a` |
| `--thread-spool-muted` | `#f8fafc` |
| `--thread-spool-border` | `#e2e8f0` |
| `--thread-spool-accent` | `#2563eb` |
| `--thread-spool-error` | `#ef4444` |

Define root-local private `--_thread-spool-*` variables for repeated design values
and distinct semantic roles: secondary text, subtle surfaces, disabled controls,
focus rings, thread lines, spacing, typography, radii, and motion. Derive colors
from public inputs where appropriate. Different roles may initially resolve to
the same color but must not become coupled merely because their defaults match.
Success uses accent with explicit success text; it needs no new public color
input in this phase. Record the change from the current teal success message as
intentional. Remove existing `dark:` variants rather than carrying over a
separate utility palette; dark themes are supplied through root theme inputs.
Do not preserve isolated teal/dark/neutral utility palettes.

Review `COMMENT_LAYOUT`, comment spacing, reply indentation, and SVG branches as
one geometry system. Move static layout into CSS. If an SVG path or component prop
requires a shared number, keep a named TypeScript source and expose its values to
CSS as private root variables; do not also hard-code the same dimensions in CSS.
If SVG geometry can instead use CSS-relative positioning, eliminate the redundant
JavaScript value. Choose and document the resulting ownership in milestone 1.
Floating UI coordinates, measured textarea sizing, and numeric animation duration
remain legitimate runtime parameters. Share animation duration between styling
and lifecycle timing; never generate utility class names from runtime values.

Tooltips inherit the owning root's variables through a portal container inside
that root. Introduce the presentation portal context when the vertical slice
needs it, rather than shipping a temporary body-level theme fallback. Check
clipping and stacking as part of the slice; package-owned animation wrappers must
not clip an open overlay outside the collapsing content.

Creating the root ref during render is safe; attach it to the existing section
during React's commit. Do not create or inspect DOM nodes during server render
or module evaluation. Mount `FloatingPortal` when the tooltip is open and pass
the owning root through its `root` prop. If that element is not available yet,
wait to mount the portal or pass a reactive element value initially set to
`null`; an empty ref must not cause fallback to `document.body`.

## Visual specification

Milestone 1 below specifies concrete values and intentional differences from the
existing fixture. Use these acceptance criteria rather than exact utility parity:

| Area | Required result |
|---|---|
| Hierarchy | A recognizable discussion heading; clear author, body, metadata, and action hierarchy; consistent type and spacing relationships. |
| Thread layout | Root/reply alignment follows one geometry system; branches meet avatar centers in open and collapsed states. Long names and actions wrap without overlap. |
| Forms | Shared create/edit/reply field and action styling; readable validation and status text; visible focus; disabled and loading controls remain identifiable. |
| Responsive layout | Full-width content adapts to narrow containers and viewport changes through fluid layout, container rules, or justified breakpoints; the old 640px value is only a baseline. |
| Prose | Paragraphs, links, lists, blockquotes, pre/code, emphasis, and strong text work from semantic HTML. Long URLs wrap; code blocks scroll within the comment. |
| Feedback and motion | Highlights, loading, errors, success, collapse, and tooltip states use the shared vocabulary. Reduced motion suppresses nonessential animation without changing lifecycle behavior. |
| Themes | Default and visibly different host themes remain readable, with distinguishable focus and interaction states. Two instances and their tooltips retain independent themes; labels and descriptions resolve within the correct instance. |

## Public customization contract

Keep these stable hooks: `.thread-spool-root`, `.thread-spool-comment`,
`.thread-spool-form`, `.thread-spool-reply`, and `.thread-spool-prose`.
All other selectors and private variables are implementation details.

Add the following presentation types in `src/react/ui/types.ts`, using type-only
imports from React and core:

```ts
export interface AvatarProps {
  author: CommentAuthor;
  size: number;
  className?: string;
}

export interface CommentContentProps {
  comment: Comment;
  className?: string;
}

export interface SignInPromptProps {
  onSignIn: () => void | Promise<void>;
  className?: string;
}

export interface ThreadSpoolClassNames {
  root?: string;
  comment?: string;
  form?: string;
  reply?: string;
}

export interface ThreadSpoolComponents {
  Avatar?: ComponentType<AvatarProps>;
  CommentContent?: ComponentType<CommentContentProps>;
  SignInPrompt?: ComponentType<SignInPromptProps>;
}
```

`ThreadSpoolProps` receives optional `classNames` and `components`; export their
five associated types from `src/index.ts`. A presentation customization provider
wraps the view in both direct and external-`ThreadSpoolProvider` modes and holds
the stable portal-root ref. In self-contained mode, place it inside the client
provider; with an external client provider, `ThreadSpool` wraps its view with the
presentation provider directly. Its hook provides empty customization and a
null-root ref for isolated subtree rendering. Do not pass presentation props to
the client provider or add them to `ThreadSpoolConfig`.

Merge custom classes with package classes on the `ThreadSpoolView` outer section,
every `CommentCard` root, every actual create/edit/inline-reply form, and every
nested reply `li` in `CommentReplies`. The create-form target is the `<form>` in
`CommentFormInput`, not the surrounding `CommentForm` div or sign-in block.
Omit absent class values. Component overrides receive the package class and the
full relevant data/callback. `Avatar` replaces the comment header's complete
avatar branch for authenticated and guest authors. Its default preserves lazy
images and the anonymous fallback. The signed-in form viewer image is outside
this override: `ThreadSpoolViewer` has no author identity and must not be cast or
given a fabricated identity to satisfy `AvatarProps`. Default content preserves
`comment.body.rendered?.value ?? comment.body.source.value` and the existing HTML
trust boundary. The sign-in prompt retains the existing `!viewer && onSignIn`
condition and invokes the host callback. `CommentContent` owns the body element
receiving `.thread-spool-prose`; `SignInPrompt` owns the complete sign-in visual
block, including its default border/container presentation. Override components
own forwarding the provided class and implementing their replacement presentation.

## Milestones

### 1. Specify the system before migrating components

**Complete — 2026-10-21.** The following specification is based on the current
source and playground styles. It establishes implementation direction for every
visual acceptance area; it does not claim browser validation or migrate runtime
code. Milestones 2 and 3 record their implementation checkpoints below. Active
reduced-motion browser acceptance remains open.

#### Inventory and shared vocabulary

| UI area and source | Current presentation and states | Direction and owner |
|---|---|---|
| `ThreadSpoolView` in `src/react/ThreadSpool.tsx` | Discussion heading, information button, collapse toggle, expanded/collapsed content, boundary fallback. | Full-width root; heading and wrapping tools row; `comments.css` owns hierarchy and `motion.css` owns collapse. |
| `CommentCard` | Avatar/fallback, author, provider link/indicator, author badge, handle, rendered body, timestamp/edited text, reply/edit/delete actions, pending delete and new-comment highlight. Header height is capped and footer does not wrap. | Fixed avatar beside a flexible identity column; wrapping names, badges and metadata; no height cap. `comments.css` owns card structure; `prose.css` owns body HTML. |
| `CommentThread`, `CommentReplies`, `ThreadLines` | Root/reply lists, parent spine, last/non-last branches, collapsed reply count, reply loading/error/load-more states. SVG dimensions partly duplicate card spacing. | One geometry system below, meaningful reply/list/branch classes, native expansion/disabled attributes and private loading/highlight data attributes. Structure belongs to `comments.css`. |
| `CommentForm`, `CommentFormInput` | Optional sign-in block, guest name or viewer image/identity/sign-out, character counts, textarea, submit rail, validation/loading/success. | Shared field, identity, actions and status parts in `forms.css`; sign-in block is a replaceable complete component. The actual create `<form>` receives the stable form hook. |
| `CommentEditForm`, `CommentInlineReplyForm` | Dashed fields, save/reply/cancel rows, delayed focus, validation/loading/success. Reply name and corner treatment depend on viewer state. | Reuse create-form fields/actions/status; edit label and reply name are purposeful variants. Preserve submission, focus and disabled conditions. No viewer-to-author conversion for the separate create-form image. |
| `CommentNav` | Top/bottom sorting and numeric pagination, selected page, disabled previous/next, ellipses; wide pagination is absolutely centered. | In-flow wrapping groups in `navigation.css`; active sort remains underlined and current page remains distinct. Preserve page selection and bottom-navigation threshold. |
| `CommentLoading`, `ErrorMessage`, `StatusMessage`, `Throbber` | Text/skeleton loading, faded refetch rows, block error/retry, inline alerts, teal success, animated status removal and text spinner. Skeleton avatar/indent differ from cards. | `feedback.css` owns readable messages, tooltip, skeleton shapes and retry; skeleton alignment uses card geometry. `motion.css` owns transitions/pulse. Preserve alert/status semantics, message priority and delays. |
| `InfoButton`, `SlideExpand` | Floating UI hover/focus/click/dismiss interactions; body portal; grid collapse clips content and builds a runtime utility class. | Root-local portal outside clipping wrappers, retained Floating UI positioning/interactions, explicit duration variable and semantic expanded state. |
| Playground shell and mock HTML | Host font/reset/prose, utility-bearing Markdown output and Tailwind CDN supply missing package styling. | Shell remains host-owned; class-free body HTML is styled by `prose.css`. Built-package isolation and CDN removal belong to milestones 2 and 3. |

Use private `--_thread-spool-*` values for the roles below. The names and values
are implementation choices, not additional public inputs. Use `rem` for type and
ordinary spacing so host text-size preferences work; thread drawing coordinates
use the shared CSS-pixel geometry described separately.

| Role | Initial value | Application |
|---|---|---|
| Spacing scale | `0.25rem`, `0.5rem`, `0.75rem`, `1rem`, `1.5rem`, `2rem` | Icon/metadata gaps; field/action gaps; compact padding; form padding; section separation; discussion/list separation. |
| Body and controls | `1rem`, weight `400`, line-height `1.6` for prose / `1.5` for controls | Root `system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif` stack, comment body, inputs and textareas; controls inherit the package font. |
| Heading / author | `1.25rem` / `1rem`, weight `600`, line-height `1.4` | Discussion hierarchy; author stays readable at all widths. |
| Secondary / metadata | `0.875rem` / `0.8125rem`, line-height `1.5` | Handles, navigation, tooltips / timestamps, counts, badges, status text. No viewport-driven text-size changes. |
| Code | `0.875em`, system monospace, line-height `1.6` | Inline code and preformatted blocks. |
| Borders / radii | `1px` default, `2px` dashed form boundary; `0.25rem` badge/code, `0.375rem` fields/cards/tooltips, circular avatars | Preserve the recognizable dashed form treatment; avoid double borders on joined guest fields. |
| Control sizing | `2rem` minimum action block size; `6rem` textarea minimum | Shared action padding `0.5rem 0.75rem`; textareas remain vertically resizable and full width. |
| Focus | `2px` accent outline; `2px` outer offset for actions, `-2px` inset offset for fields | Visible keyboard focus; the inset field ring stays complete inside collapse clips and joined borders (refined during milestone 2 review). |
| Motion | `150ms` interaction, `200ms` loading fade, `300ms` collapse/chevron/status exit, `400ms` highlight color; `ease-out` collapse | Milestone 3 consumes the 150ms interaction and 200ms loading roles in CSS; milestone 2 implements the 300ms/400ms roles shared with lifecycle code. The collapse duration also drives exit cleanup, status removal and form focus delay. Never interpolate utility names. |
| Retained lifecycle timing | `500ms` delayed loader, `1000ms` success dwell, `2000ms` new-comment highlight, `80ms` spinner frame | Preserve current behavior; keep these distinct from transition durations. |
| Overlay | `24rem` maximum tooltip width, viewport gutter `8px`, reference offset `6px`, local overlay z-index `50` | Wrap long help text; retain Floating UI placement/shift. Do not add a stacking context or clipping to the root. |

`src/react/ui/utils/motion.ts` will own timings consumed by both CSS and React.
Serialize shared numeric durations as private variables (including an explicit
`SlideExpand` duration override); CSS must not repeat their numeric defaults.
CSS-only skeleton pulse uses `1.5s`. Under `prefers-reduced-motion: reduce`, remove
collapse/chevron/color transitions and pulse, freeze the text spinner, and use
instant pagination scrolling. Browser preference reads belong in guarded effects
or event handlers. Keep cleanup, focus, message dwell and mount/unmount behavior
on the same lifecycle path even when visual motion is suppressed.

| Private color role | Derivation from public inputs |
|---|---|
| Primary text / surface | Foreground / background. |
| Secondary text | `color-mix(in srgb, foreground 70%, background)`; use for handles, timestamps and supplementary actions instead of independent low-opacity text. |
| Subtle surface / disabled surface | Muted, held in separate variables for separate roles. |
| Disabled text | `color-mix(in srgb, foreground 55%, background)`; retain disabled attributes and suppress hover treatment without fading all content. |
| Thread line / focus ring | Border / accent, as separate semantic variables. |
| Highlight / author badge surface | Accent `8%` / `10%` mixed with background. Success text uses accent with explicit success wording. |
| Error text / error boundary | Error `80%` mixed with foreground / error input. This deepens default red text against white while preserving the host error hue. |
| Overlay shadow | Foreground `18%` mixed with transparent; no fixed light/dark shadow palette. |

Declare these derived values on each root. Verify text, focus and interaction
contrast in the default and alternate fixture themes during milestone 2; adjust
private derivations there if necessary. Hosts remain responsible for choosing
readable public input combinations.

During refetch, retain the existing rows at full text contrast and show loading
text with the shared throbber beside navigation. Initial and reply skeletons use
the subtle surface and thread geometry; empty lists retain their explicit empty
message. Inline validation uses the error-text role and `role="alert"`; block
errors retain their heading, explanation and retry action. Success and pending
messages keep their status/live-region semantics.

#### Geometry: one TypeScript source, CSS layout

Retain SVG branches and numeric `AvatarProps.size`. Accordingly,
`src/react/ui/utils/layout.ts` is the single source for shared geometry. Extend
`COMMENT_LAYOUT` with the named base values below and derive all relationships
there. Export values to CSS as root-local private properties; CSS consumes them
for padding, sizing and positioning rather than repeating literal dimensions.
SVG paths and default/override avatar props read that same source. This is a
bounded geometry bridge, not permission for static inline layout throughout cards.

| Geometry role | Source value or relationship |
|---|---|
| Comment avatar / avatar gap | `32px` / `8px`; center `16px`, content/reply step `32 + 8 = 40px`. |
| Root thread gap / reply leading space | `16px` each, named separately. A root thread owns its gap once; a reply row owns its leading padding once. Remove cumulative thread/card margins. |
| Parent spine | Root avatar center at `16px`; relative to the indented content/reply column its offset is `16 - 40 = -24px`. |
| Open branch center | Reply leading space plus avatar center: `16 + 16 = 32px` from reply-row top. |
| Branch curve / stroke / hit area / seam overlap | `12px` radius / `2px` visible stroke / `16px` transparent hit stroke / `1px` overlap between consecutive segments. |
| Open branch reach | `40px` from parent spine to reply avatar center; paint the branch beneath the avatar. |
| Collapsed row / branch center / reach | Minimum height `24px`, center `12px`; reach `40 - 16 = 24px` to the toggle's inline start. |

Anchor the parent spine to the card/header geometry, starting at its avatar
center and continuing to the reply-list boundary. Each reply row continues that
spine; the last row stops at its own avatar center. The curved horizontal branch
meets that center behind the avatar, so opaque default avatar surfaces cover it.
Collapsed rows use their named center and curve instead of a phantom avatar.
Keep SVG overflow visible for strokes/hit areas. Preserve existing line-click
behavior and the labeled reply-toggle button as the keyboard control.

Avatars stay at the top of a wrapping header; growing names, badges or handles
increase row height without moving the avatar center or changing branch offsets.
Use relative containing blocks with explicit row padding so collapsing body/forms
or loading more replies changes spine length, not branch alignment. Skeletons
use the same `32px` avatar and `40px` content step instead of the present `28px`
and `36px`. The create-form viewer image stays a separate `28px` presentation.
Indent exactly one reply level; retain the existing one-level behavior.

#### Responsive strategy and the 640px baseline

Choose fluid, in-flow layouts with no package viewport breakpoint initially.
The package fills its assigned width with `min-inline-size: 0` on shrinking
columns; it imposes no page width or shell padding. A narrow discussion alongside
a wide host page must behave like a narrow discussion on a phone. Flex wrapping
and full-width fields meet that requirement without querying the viewport or
adding container containment around overlays.

| Existing `sm:` purpose (640px baseline) | Replacement decision |
|---|---|
| Form/action layout (`CommentFormInput`, `CommentForm`) | Remove the wide submit side rail, reversed action direction and breakpoint border switch. Use one full-width field stack, followed by a separated, wrapping actions row in all forms. Sign-in/sign-out labels may wrap; reserve space for counts without overlaying input text. |
| Navigation (`CommentNav`) | Use an in-flow sort group and pagination group with wrapping and a `1rem` gap; place groups at opposite ends when they fit, stack otherwise. Preserve DOM/keyboard order: sorting then pages. Page buttons/ellipses can wrap within their group; remove absolute centering and narrow column reversal. |
| Typography (`CommentCard`, form fields, sign-in, navigation, tooltip) | Apply the fixed role scale above across widths; remove header height caps and identical responsive icon-size rules. Long names/handles and action groups wrap; input text remains `1rem`. The playground article's responsive heading belongs to the host shell. |
| Scroll offsets (`CommentList`) | Replace the 168px/136px intent of `scroll-mt-42`/`sm:scroll-mt-34` with package list `scroll-margin-block-start: 2rem`. No host header height is assumed. A sticky-header host sets `scroll-padding-block-start` on its own scroll container. Preserve existing scroll targets and scheduling. |

Keep the `40px` reply step at narrow widths; recover usable space by wrapping
content rather than scaling avatars or drawing geometry. Allow long URLs and
unbroken names to wrap with `overflow-wrap: anywhere`. Code blocks alone scroll
horizontally within the body; constrain grid/flex children and `pre` to the
available width. Do not hide overflow on the root to mask layout problems.

The slice must check 320px and 390px viewports, a 320px discussion column within
a wide viewport, and 640px/768px discussion columns. Include a long author name,
provider/author badges, all available actions, multi-digit page numbers, both
viewer and guest forms, and open/collapsed replies. These are validation cases,
not new breakpoint definitions; any later breakpoint requires a recorded need.

#### Prose, ownership and override examples

`prose.module.css` styles semantic HTML beneath the forwarded local prose class: paragraphs
use `0.5rem` block spacing with no first/last outer margin; links use accent and
an underline; lists retain markers and `1.5rem` inline indentation with `0.25rem`
item gaps. Blockquotes use a `2px` border-role rule, secondary text and `0.75rem`
inline padding. Preformatted blocks use muted surfaces, `0.75rem` padding and
local horizontal scrolling; inline code uses `0.125rem 0.25rem` padding. Preserve
emphasis and weight-600 strong text. No mock HTML classes or host prose styles
may be required. Keep the existing body selection and backend sanitization
boundary specified above; this milestone changes no rendering behavior.

The global entry assigns layers through imports:

```css
@import "./styles/layers.css";
@import "./styles/theme.css" layer(thread-spool.theme);
@import "./styles/base.css" layer(thread-spool.base);
@import "./styles/motion.css" layer(thread-spool.components);
```

Each module imports `layers.css`, then wraps its local rules in
`@layer thread-spool.components` and `:where(:global(.thread-spool-root))`.
`theme.css` owns public defaults and root-local derived roles; `base.css` owns
scoped box sizing (including pseudo-elements), the system font, inherited control
color/type, heading/list/control resets and focus/disabled affordances. Prose
restores semantic list presentation. Component modules own their parts and motion;
shared form, prose, and control modules own reusable presentation vocabulary.
Native attributes drive native states; use private data attributes for loading
and highlight states. The five stable hooks and six theme inputs are the CSS API;
module classes, geometry/motion variables and data attributes remain private.

A host can supply normal unlayered classes through the approved props:

```tsx
import { ThreadSpool } from "@icouldbreathe/thread-spool";
import "@icouldbreathe/thread-spool/style.css";

<ThreadSpool
  adapter={adapter}
  sessionKey={sessionKey}
  discussionId="example"
  classNames={{ root: "discussion-night", comment: "discussion-card" }}
/>
```

```css
.discussion-night {
  --thread-spool-background: #0b1220;
  --thread-spool-foreground: #e2e8f0;
  --thread-spool-muted: #172033;
  --thread-spool-border: #475569;
  --thread-spool-accent: #93c5fd;
  --thread-spool-error: #fda4af;
}
.discussion-card { border-radius: 1rem; }
```

These overrides win over normal package layer declarations regardless of load
order or the order of class names. A layered host instead declares the top-level
order `@layer thread-spool, host;` before importing package CSS and puts the same
rules inside `@layer host { ... }`. Neither example requires `!important` or
private selectors. `classNames.form` targets every actual create/edit/reply form;
`classNames.reply` targets reply `li` elements. The three component replacements
and their prop/forwarding responsibilities remain exactly as specified in the
public customization contract, in both client-provider modes.

#### Portal placement and stacking

The presentation provider holds the root ref; commit attaches it to the existing
outer section. Mount an open tooltip's `FloatingPortal` only once that owning
element is available, passing it as `root`. Its generated container is a direct
root child outside every `SlideExpand` clipping wrapper. It inherits public and
derived theme values through DOM ancestry; no theme copying or body fallback is
needed. Keep root overflow visible and avoid root transforms, paint containment
or unnecessary stacking contexts. Floating UI retains runtime coordinates,
offset/shift/placement and hover/focus/click/dismiss semantics. Dismiss a tooltip
whose trigger becomes hidden or inert during collapse.

Milestone 2 must open the discussion tooltip near a viewport edge and across the
bounds of expanded/collapsing content. Use a fixture-only trigger inside a
collapse wrapper to check that package wrappers cannot cut an open overlay, and
repeat under two different root themes. Also verify unique form/heading/status
IDs and local label/description references in both provider modes. Ref creation
is SSR-safe; node access and portal mounting wait for commit/client interaction.

#### Intentional visual changes and completion record

- Normalize body/control text to `1rem`, author text to `1rem`, and secondary
  roles to the shared scale; remove viewport type jumps and constrained headers.
- Consolidate duplicate thread/card gaps and align skeletons with real avatars;
  extend branch reach to the avatar center using the shared geometry.
- Put create/edit/reply actions beneath fields at all widths, with consistent
  padding, borders and wrapping. Preserve the dashed form identity.
- Let sorting/pages wrap in flow instead of absolute centering or visual order
  reversal; replace host-specific scroll offsets with package spacing.
- Replace teal success and isolated dark/neutral palettes with per-root roles;
  use readable secondary/error text, explicit focus rings and identifiable
  disabled controls. Indicate refetch without fading entire readable cards.
- Supply complete list/quote/code/link typography and root-owned tooltip themes;
  suppress nonessential animation for reduced motion while retaining timing.

Milestone 1's gate is satisfied by the source inventory, value/role tables,
geometry ownership, responsive decisions, scoped file/layer ownership and public
override/portal examples above. The target styling contract and parent plan agree
with these choices. Runtime implementation, built artifacts, contrast/layout
inspection and visual acceptance evidence are the milestone 2/3 gates below.

Documentation validation: both changed plan files pass the frontmatter JSON
schema; `lychee --offline --include-fragments --no-progress` reports eight links
OK and zero errors across them. Whitespace checks pass. No runtime tests are
required for this documentation-only milestone.

### 2. Validate a comment/reply/form vertical slice

Implement the theme, baseline, shared form vocabulary, comment/reply structure,
prose, and required feedback/motion for one representative path in the real
playground. Include a tooltip and the public customization seams so the slice
proves override precedence, portal inheritance, and geometry together. Use seeded
comments/replies and the existing adapter/session behavior.

Remove Tailwind from the slice's markup. Create a separate HTML entry for an
isolated consumer fixture with no Tailwind script, shared playground stylesheet,
or host rules targeting package internals. An in-app switch under the existing
CDN-loading `index.html` does not establish isolation. A Vite-served consumer is
sufficient; a static page with import maps is optional. Resolve the package entry
and stylesheet to built artifacts, without source aliases, and let the consumer
resolve React and its runtime subpaths from the installed dependencies. Keep the
seeded mock adapter as fixture code; it need not be duplicated as static JS.
Existing unconverted views are not completion evidence.

Import package CSS from `src/react/ThreadSpool.tsx`, configure Vite's library CSS
filename as `style`, and add declaration generation rooted at `src/index.ts`.
Ensure declarations survive the JS build's output-directory cleanup. Resolve
internal `@/` aliases in emitted declarations through rewriting, bundling, or
relative source imports; no specific declaration tool is required. Validate the
result through a separate consumer TypeScript check using the package's public
exports, without the repository's source aliases or source-file resolution.
The consumer exercises the customization types and props; it must check library
declarations as well as its own source (`skipLibCheck: false`).

Before prose verification, seed class-free semantic HTML in `body.rendered` for
lists, blockquotes, fenced-code output (`pre`/`code`), and long unbroken URLs,
alongside paragraphs, links, emphasis, and strong text. Remove presentation
classes from existing mock Markdown output. Extending the mock parser to support
more Markdown syntax is unnecessary for this typography check.

Make form, field, label, status, and description IDs instance-safe, using React
`useId` or an equivalent SSR-stable mechanism. Review the discussion heading ID
and any other document-wide identifiers in the same pass. Update associated
`htmlFor`, ARIA references, and any selectors/navigation that use those IDs.
Two-instance coverage must verify that labels and descriptions reference their
own controls and messages, including edit and inline-reply forms.

Temporary fixture scaffolding must have a removal step in milestone 3; avoid
temporary production theme mechanisms.

Add focused public-entry integration coverage in `test/styling-contract.test.tsx`:
custom classes coexist with package hooks, all three replacements receive their
props, the custom sign-in action works, and default rendering works when overrides
are absent. Verify that form customization targets the actual forms and that
two instances have independent label/description associations. Cover both
integration modes without duplicating every permutation. Use the established
fake adapter and deterministic root/reply fixtures.

Completion gate: focused customization, SSR, root, and comment-card tests pass;
`pnpm build` emits non-empty `dist/style.css` and `dist/index.d.ts`, and the
separate consumer type-check passes. The isolated consumer renders the slice
from the built package and stylesheet. Browser inspection proves its responsive
layout, focus, prose, replies, tooltip, reduced motion, two themes, and ordinary
host overrides. Record visual findings and adjust the system before extending it.

#### Milestone 2 checkpoint evidence — 2026-10-21

**Implementation and independent source review complete; one browser acceptance
check remains unverified.** At this checkpoint, work paused before milestone 3.
Active reduced-motion
visual verification still needs a browser with media emulation or a system with
the preference enabled; do not count inspection of its CSS rules as that check.

Primary ownership covered `src/react/`, public-entry tests, semantic playground
prose and the temporary clipping probe. One delegated build/consumer agent owned
`package.json`, Vite/declaration configuration, `scripts/`, `consumer.html` and
`consumer/`. A separate read-only agent independently reviewed the integrated UI,
CSS, tests, build and consumer boundaries. Existing architecture/research edits
were preserved.

Implemented the presentation-only types/provider and all three replacements,
class composition on roots/cards/actual forms/reply list items, root-scoped
layered styles, shared numeric SVG/CSS geometry, semantic prose, create/edit/reply
form styles, feedback and collapse motion. Root and field/status/heading IDs are
instance-safe. Tooltips mount only with a committed reactive owning root and
portal outside clipping wrappers; isolated subtrees retain a null-root fallback.
`ThreadSpoolConfig` and the client provider have no presentation props.

The ordinary playground uses the converted path and seeded class-free prose;
`playground/StylingSlice.tsx` supplies the fixture-only clipping trigger. The
separate `consumer.html` resolves the package's public exports to `dist/` with no
source alias, Tailwind script, playground stylesheet or private host selector.
It has default and night instances, an Avatar replacement, ordinary host class
overrides, exact-width controls, viewer/guest switches, reset and failure/slow
request controls. It documents restarting its Vite server after rebuilding dist;
Vite otherwise served an older cached CSS transform during verification.

| Verification | Result |
|---|---|
| `pnpm exec vitest run test/styling-contract.test.tsx test/ssr.test.tsx test/thread-spool.test.tsx test/comment-card.test.tsx --maxWorkers=1 --testTimeout=20000` | Four files, **27 tests passed**. New coverage includes all replacements/props, guest/authenticated avatars, both provider modes, actual form class targets, local create/edit/reply references, root-local portals and cached-refetch announcements. |
| `pnpm build` | Passed. Non-empty `dist/style.css` **14,703 bytes**, `dist/index.d.ts` **1,496 bytes**; declarations emitted after JS output cleanup. The existing UMD browser-global `react/jsx-runtime` warning remains; supported ESM/CommonJS consumption is unchanged. |
| `pnpm verify:consumer` | Passed public CSS inputs/hooks, customization exports, **61 alias-free declarations** and strict consumer compilation with `skipLibCheck: false`. Consumer resolution audit included 125 files and zero `src/` files. |
| Built-package node SSR | Seeded `prefetchThreadSpoolQueries` cache rendered real content through `dist/thread-spool.js` with `react-dom/server`, without DOM globals. Passed. |
| `pnpm exec tsc -b`, `pnpm lint` | Passed after integration; final rerun includes the cached-refetch regression test. |
| Slice source audit | No old palette/host prose/`sm:`/`dark:` utilities remain in converted cards, replies, forms, tooltip, collapse or mock HTML. The only slice inline style is its legitimate numeric animation variable; root geometry/motion variables share TypeScript sources. |

Initial default-5s test attempts timed out on this host. The first invocation
using `pnpm test -- ...` also expanded to the whole suite rather than filtering;
a new fixture incorrectly assumed moderator edit capability and was corrected
to the existing owner policy. Another attempt ended with exit 143 before results.
The final explicit, serial, 20s-per-test command above passed; shared test defaults
were not relaxed. Runtime tests were not used to assert CSS source text.

| Browser case | Observed evidence |
|---|---|
| Responsive layout | At 320px discussion width in a wide viewport both roots had `clientWidth = scrollWidth = 320`. Exact 640px and 768px columns also matched. At 320px/390px viewports the shell and both roots had no horizontal overflow. Long names, badges, fields and actions wrapped. |
| Prose and geometry | Semantic paragraph/link/list/quote/code/emphasis/strong markup rendered with package CSS. A long code block scrolled 2,880px of content inside a 280px block in the 320px root. Open SVG endpoints matched reply avatar centers at `(40px, 32px)` from the branch origin; collapsed rows were 24px high with branch center 12px and reach 24px. Spine-click collapse and keyboard expansion worked; more replies loaded independently. |
| Focus and feedback | Keyboard focus on a textarea computed a full `2px` accent ring at `-2px` offset and was visually intact at narrow width. Pending submissions disabled field/submit controls and showed Posting text/spinner; an injected rejection produced the local alert. Save, guest create and inline reply produced Updated/Posted feedback and canonical rendered content. Cached refetch displayed Updating comments while keeping rows readable. |
| Themes and overrides | Default root computed white / `#0f172a`; night root computed `#0b1220` / `#e2e8f0`. Tooltips were direct portal descendants of their respective roots and inherited distinct foreground/surface colors. The ordinary host card class computed a 16px radius over the package's 6px default; Avatar override received guest/authenticated authors. |
| Clipping and instance semantics | Playground probe tooltip extended beyond its `overflow: hidden` animation child while its portal remained a direct root child; collapsing the trigger removed the tooltip. Two-instance field labels, heading IDs and description references were unique and local, including edit/reply forms in tests. |
| Interaction preservation | Exercised discussion/reply collapse, sort, numeric next-page navigation, reply loading, edit/save, inline reply, guest creation, sign-in/sign-out, viewer changes, reset, pending submission and injected mutation error. |
| Isolation and diagnostics | Browser stylesheet origins were only `dist/style.css` and `consumer/shell.css`; scripts had no Tailwind request. No unexpected warning/error logs in the consumer; the deliberate rejected mutation logged its expected application error. The ordinary playground still reports its retained CDN warning. |
| Reduced motion | Browser CSSOM contained the emitted reduce media rule disabling collapse/chevron/highlight transitions and replacing the animated spinner with static text. The current browser preference was false, and exposed CUA capabilities offer viewport control but no media emulation. **Active reduced-motion visual/lifecycle verification remains unverified.** |

Review findings resolved: (1) outer field outlines were clipped by collapse
wrappers, so fields now use the inset offset above while actions keep outer
outlines; (2) removing row opacity had removed refetch feedback, so a scoped
status/throbber now appears beside navigation. The reviewer rechecked both fixes
and reported no remaining blocking source findings. Browser reinspection used
the final 14,703-byte stylesheet after the consumer server restart.

Final cleanup: both development servers were stopped, temporary browser tabs
closed and the viewport override reset. Changed documentation frontmatter,
relative links/fragments (11 links across the brief, parent plan and updated
integration contract) and whitespace checks passed.

Theoretical sRGB contrast checks for these exact fixture inputs yielded primary /
secondary / accent / error text ratios of 17.85 / 6.64 / 5.17 / 5.26 against the
default background and 15.19 / 7.80 / 10.38 / 10.73 against the night background.
These calculations supplement visual inspection; arbitrary host palettes remain
a host choice.

Remaining scope and limitations at this checkpoint:

- Active reduced-motion browser verification is still required as stated above.
  The ordinary navigation's reduced-motion scrolling belongs to its milestone 3
  migration; no claim is made that the remaining utility UI is complete.
- Navigation, loading skeletons, empty-state/remaining list wrappers and ordinary
  playground shell styling remain unconverted. Without Tailwind the consumer's
  navigation currently concatenates sort labels/page buttons; it is outside the
  accepted comment/reply/form slice and must be migrated in milestone 3.
- `index.html` still loads the CDN and playground host tokens/prose/thread-line
  rules and stale fixture config keys remain for milestone 3 cleanup. The CDN
  reset affects semantic list markers in the ordinary playground; standalone
  prose acceptance comes from the isolated consumer.
- Remove `playground/StylingSlice.tsx` and its App mount in milestone 3 after the
  clipping case is retained in an appropriate permanent fixture/test. Keep the
  useful isolated consumer cases and finish them as the standalone fixture.
- The full final `pnpm verify` gate remains milestone 3 work. Only the focused
  checkpoint suite, compilation, lint, build and consumer gates are claimed here.

#### External review follow-up — 2026-10-22

The supplied review approved with comments and identified nine minor presentation
items. Rechecked them against the source and milestone 1 specification; each is
fixed or explicitly accepted below. This follow-up remains within milestone 2.

| Finding | Resolution |
|---|---|
| T1 — root separation | Restored package-owned `2rem` root start margin using the section spacing role. Host shell padding remains host-owned. |
| C1 — author capitalization | Accepted deliberately: display names retain the exact case supplied by the author/backend. Automatic CSS capitalization can alter intentional names such as `morgan deVries`; no transform is applied. |
| C2 — generic authenticated badge | Restored inline flex, centered icon/text alignment and the shared 4px gap. Added a non-GitHub consumer fixture on page 2 to exercise it. |
| C3 — anonymous fallback avatar | Restored 4px internal padding, leaving a 24px glyph within the shared 32px avatar box. Use the secondary text role instead of reducing opacity on the whole avatar; its surface stays opaque over the branch. |
| E1 — block errors | Restored section spacing, 18px error title, a 12px detail gap and padded retry control with a minimum 32px block size. |
| I1 — information open state | The existing private `data-open` now drives accent color on the open information button. |
| F1 — submit/cancel markers | Removed unused classes. Shared action styling and accent hover are intentional; the explicit Save/Reply/Cancel labels distinguish purpose. |
| F2 — inline-reply wrapper | Removed the unused class. Joined fields, padded status and the separated action row use the common form vocabulary; an extra wrapper-wide gap is unnecessary. |
| F3 — unused motion roles | Removed unused 150ms/200ms constants and root variables. Preserve readable cached rows and the explicit Updating comments status; loading/skeleton fades remain milestone 3 work. |

Also removed unused metadata/action/provider classes and the unused 1.5rem private
spacing variable. Dropped redundant thread loading plumbing; replies now expose
native `aria-busy` rather than an unconsumed styling attribute. Updated the public
type export block to one name per line and documented declaration generation and
the consumer commands in `DEVELOPMENT.md`.

The declaration helper now avoids no-op writes and checks that rewritten aliases
resolve to emitted declarations. Retained the documented `./style.css` export
without optional package `style` metadata. The spinner's shared weight-600
monospace treatment, unchanged Loading label and schema-valid date formatting
are accepted. Pre-existing unused `ThreadConnector` remains milestone 3 cleanup.
No compatibility shim, public styling hook or extra animation was introduced.

Follow-up verification: the same four focused test files passed **27/27 tests**
with the recorded serial/20s command; `pnpm lint`, `pnpm build` and
`pnpm verify:consumer` passed. The latest CSS artifact is **15,288 bytes**, the
public declaration entry remains **1,496 bytes**, and all **61 declarations**
remain alias-free. A second declaration-finalizer run preserved all 61 mtimes.
Independent read-only review found no substantive regression in the changes.

Browser inspection against the rebuilt package confirmed 32px root separation;
a 32px fallback with 4px padding, secondary-color glyph and opaque surface;
4px authenticated-badge gap with zero icon/text center offset; preserved
`morgan deVries` case; and an accent-colored open information button. A 320px
root retained equal client/scroll width. The block-error view computed an 18px
title, 12px detail separation, 32px outer spacing and an `8px 12px`-padded retry
button with 40px height; retry restored comment content. The consumer's read-fault
control now refetches active queries only, preventing an inactive cached page from
consuming its one-shot rejection. Library mutation/query behavior is unchanged.

The review's closing sentence groups the standalone fixture with unverified
checks; the isolated fixture was already browser-verified as recorded above.
Active reduced-motion browser acceptance is the outstanding check, and this
follow-up does not mark it complete.

### 3. Apply the system throughout and finish the standalone fixture

Convert remaining navigation, forms, lists, skeletons, error boundaries, and other
presentation to the established vocabulary. Use semantic attributes for existing
states and explicit data attributes for other states. Consolidate duplicated form
rules and remove obsolete geometry constants/styles once their replacements work.

Remove the Tailwind CDN/config from `index.html`, leaving metadata and the Vite
entry. Give the playground shell its own `playground-*` classes. Remove host
`--color-*`, `.app-prose-comments`, and `.thread-line` rules. Remove stale fixture
config keys `editWindowMinutes` and `adminUsernames` without introducing replacement
behavior. Their current inferred `useMemo` result passes TypeScript's structural
assignment despite the extra keys, so verify removal explicitly in the audit.

Finish the isolated built-package consumer as the standalone fixture. Use root
theme inputs and an Avatar override to demonstrate customization. Retain a
default rendering case, two independently themed instances, and a normal host
class override so browser review can verify each supported mechanism. The host
stylesheet styles its shell and documented customization hooks only. Remove slice
scaffolding and retain useful development cases in the ordinary playground.

Completion gate: the complete UI satisfies the visual specification with package
CSS alone. No framework/runtime styling dependency, utility stylesheet replica,
or host selectors for internal package elements remain. Run the final gate below.

#### Milestone 3 implementation checkpoint — 2026-10-22

The remaining navigation, loading and empty-state presentation now uses package
CSS. Sorting exposes `aria-pressed`, pagination exposes `aria-current`, and
navigation wraps in normal flow. Skeleton geometry consumes the same private
root values as comments. The 150ms interaction and 200ms loader-entry roles are
CSS-only; existing lifecycle delays remain unchanged. Pagination scrolling reads
the reduced-motion preference in its interaction callback and selects instant
scrolling when requested. Reduced-motion CSS also disables skeleton pulses and
loader entry animation.

Removed the Tailwind CDN/config, old host tokens/prose/thread-line rules, stale
fixture config keys, unused `ThreadConnector`, and temporary styling-slice mount
and file. A permanent integration regression now covers a root-owned tooltip
being dismissed when its content trigger becomes inert. The ordinary playground
uses shell-owned `playground-*` classes and local SVG avatar data URLs, so mock
mode does not depend on an external image service. The built consumer retains
both themes, provider modes, Avatar replacement and ordinary host class overrides,
and adds an empty-discussion control. Separate Vite dependency caches prevent
the two development servers from invalidating one another's optimized modules.

| Gate | Evidence |
|---|---|
| `pnpm verify` | **12 files, 67 tests passed**, followed by successful TypeScript and ESLint checks. Navigation tests exercise both motion preferences and preserve the scheduled scroll timing. Form-reference cases are split by provider mode and edit/reply operation. The styling integration file uses an explicit 15s test budget because concurrent jsdom workers exceeded the default 5s in different cases; assertions and async query timeouts remain intact. Earlier full runs failed only on those test timeouts. |
| `pnpm build` | Passed. CSS artifact is **19,588 bytes**, declaration entry **1,496 bytes**, with **61 alias-free declarations**. The existing unsupported UMD browser-global JSX-runtime diagnostic remains; ESM/CommonJS consumption is unchanged. |
| `pnpm verify:consumer` | Artifact/public-hook checks and independent strict consumer compilation passed. Repeated after the consumer cache configuration change. |
| Built SSR smoke | Imported the built ESM artifact and rendered `ThreadSpool` without DOM globals; emitted the expected root in 3,141 bytes of markup. |
| Source/ownership audit | No CDN/config, old host tokens, palette utilities, stale fixture keys or temporary slice references remain in the migrated UI/playground entry. Literal JSX classes belong to package or playground vocabulary. Structural search matches in CSS are real declarations such as `flex-wrap`, not utility selectors. Shared forms, scoped baseline/layers, root theme inputs and geometry ownership remain intact. |
| Documentation | Frontmatter schema, local Markdown links/fragments and whitespace checks passed. |

Browser checks used the rebuilt package consumer and the ordinary mock playground:

- Both roots had equal client/scroll widths at exact **320px, 640px and 768px**
  column widths. At a 320px viewport, the consumer roots shrank to 273px and
  the playground root to 223px, with no document or root horizontal overflow.
  Wide playground layout also passed at a 1440px viewport.
- Default/night backgrounds remained white / `#0b1220`. The ordinary host class
  still changed the card radius from 6px to 16px. Tooltip text inherited its
  owning root's foreground; IDs were unique and all label/description references
  stayed inside their instance. Prose list markers now also appear in the
  ordinary playground after removal of the CDN reset.
- Sorting and next-page navigation worked with selected/current semantics.
  Delayed reply skeletons computed **32px avatars and 40px content indent**, with
  the scoped pulse animation. The empty-state control affected only its instance.
- Rechecked edit/cancel, reply loading, authenticated posting, disabled pending
  controls and spinner, guest posting, sign-in/sign-out, viewer selection and
  mock reset. Keyboard focus computed a visible 2px accent outline. Both browser
  tabs reported **no warning/error logs** during these checks.

Intentional visual changes: responsive navigation replaces utility-positioned
pagination; loading, skeleton and empty states use theme roles; the shell has
explicit styles; mock avatars use local initials. These extend the milestone 1
specification without changing adapter, authentication or mutation contracts.
Milestone 2's detailed interaction/geometry/error evidence remains applicable to
its retained components.

**Remaining acceptance limitation:** active reduced-motion browser verification
is still unverified. The available in-app browser exposes visibility and viewport
controls but no media-preference emulation. Automated navigation preference tests
and the emitted media rules supplement this check; they do not establish visual
or lifecycle acceptance with the preference active. No action is pending from the
user. Phase 6 remains in progress until that browser gate is resolved. Live API
integration was not exercised in this styling checkpoint. Development servers
were stopped, temporary tabs closed, and viewport overrides reset. This records
the milestone 3 checkpoint; later authoring work is recorded separately below.

## Verification and completion evidence

After milestone 1, validate documentation frontmatter, relative links, and agreement
with the architecture and parent plan. Runtime tests are unnecessary for docs-only
work. For milestones 2 and 3 use these checks:

1. Run `pnpm exec vitest run test/styling-contract.test.tsx test/ssr.test.tsx test/thread-spool.test.tsx test/comment-card.test.tsx`
   after the slice; ensure matching tests execute. Run `pnpm verify` for the final
   full regression, TypeScript, and lint gate.
2. Run `pnpm build`. Check that `package.json.exports["./style.css"]` resolves to
   non-empty `dist/style.css`, that it includes all six public variables and five
   stable hooks, and that `dist/index.d.ts` exposes the new customization types
   and `ThreadSpoolProps` fields. Check all emitted declarations for unresolved
   `@/` specifiers and run the separate consumer type-check through the package's
   public exports. Keep these as artifact/consumer checks, not brittle source-text
   unit tests.
3. Serve the isolated consumer fixture and ordinary playground (Vite via
   `pnpm dev --host 127.0.0.1` is sufficient) and inspect them in a browser.
   Verify default styling, visibly different themes, tooltip inheritance, a host
   class override, narrow/wide layouts, long content, keyboard focus, disabled and
   loading states, reduced motion, thread alignment, and instance-local
   label/description associations. Exercise collapse, sort,
   pagination, reply loading, create/edit forms, viewer changes, sign-in/sign-out,
   anonymous posting, and mock reset. Record intentional visual changes and any
   remaining limitations; stop the dev server afterward.
4. Audit `src/react/`, `playground/`, and `index.html` for the CDN/config, old host
   tokens (`text-foreground`, `bg-background`, `bg-muted`, `text-accent`,
   `bg-accent`, `border-border`, `bg-border`, `text-error`, `border-error`),
   stale fixture keys (`editWindowMinutes`, `adminUsernames`), old host token
   variables (`--color-*`), `app-prose-comments`, palette utilities, and structural
   utility strings found during discovery. Inspect remaining matches in context;
   require no styling dependency on them and no generic utility replica. Verify
   mock mode has no console/network errors or Tailwind request.
5. Review source ownership as well as appearance: shared form rules, role-based
   values, low specificity, scoped baseline, documented public/private boundaries,
   and one source for geometry shared with JavaScript. A zero-match scan alone
   does not establish the architecture's quality.

## CSS Modules authoring follow-up — 2026-10-22

After milestone 3, source readability prompted an internal authoring migration.
The responsibility-based plain CSS rules moved into 17 CSS Modules, using short
local names and readable declarations. Modules live beside their components,
with shared forms, prose and controls under `src/react/ui/styles/`; the root view
has `src/react/ThreadSpool.module.css`. The delivered structure is shown above.

Changes delivered:

- Component TSX imports scoped classes; only the five documented public class
  hooks remain global. Host classes and replacement components receive composed
  classes as before.
- Each module declares the package component layer and imports shared layer
  order. Theme defaults, baseline and shared link/button transitions stay global
  and scoped to the discussion root.
- Feature motion, keyframes and reduced-motion rules moved with their owning
  modules. Base avatar and anonymous-fallback styles share a module so their
  precedence is explicit.
- Vite extracts the modules into the existing single `style.css` export, without
  a styling runtime, new consumer configuration or new styling dependency.
- Artifact checks reject unresolved CSS Modules selectors, internal global
  package classes and CSS imports leaking into declarations. Authoring guidance
  was added to DEVELOPMENT.md.

Recorded post-migration validation: `pnpm verify` passed all **67 tests** plus
TypeScript and ESLint; `pnpm build` and `pnpm verify:consumer` passed, including
**61 alias-free declarations**. The existing UMD browser-global JSX-runtime
warning remains. Browser checks confirmed the built consumer's default and night
themes at a 320px container width, including the root-owned night-theme tooltip.
These checks did not resolve active reduced-motion browser acceptance.

No visual redesign, adapter/model change, public customization change or portal
ownership change was intended. Historical milestone references to the former
responsibility-based stylesheets describe their implementation checkpoints.

## Separate follow-up: UI area organization

The CSS Modules migration improved local naming but introduced too many small
stylesheets beside a flat component collection. Discussion of those ergonomics
produced the [UI Area Organization and CSS Module Consolidation plan](../ui-area-organization/plan.md).
Its agreed direction is grouped UI areas, with `comments/card/` and
`comments/thread/` subareas, shared family modules, and smaller areas kept flat.

Execution started on 2026-10-22. The plan records its inventory, baseline and
verification checkpoint in its [execution record](../ui-area-organization/execution.md).
The delivered Phase 6 layout above remains a historical checkpoint. The separate
initiative has three execution phases and covers
component/file organization, CSS consolidation, class-collision auditing,
import updates and regression verification. Runtime styling, CSS-in-JS, Linaria,
and an unrelated redesign are outside its scope.

The plan is a separate initiative arising from this phase, not an additional
Phase 6 milestone or a new package-extraction phase. Phase 6 owns the outstanding
reduced-motion acceptance gate; the follow-up owns organization work and its own
regression checks. Preserve these checkpoint records when updating the living
architecture and developer guidance during that plan's execution.


## Manual reduced-motion acceptance — 2026-10-22

Following browser emulation guidance and the reduced-motion consumer checklist,
the user confirmed: “I checked it, everything happens instantly.” This is accepted
as the user's manual browser sign-off for the final Phase 6 gate. Existing
ordinary-motion browser results and automated lifecycle/navigation checks remain
supporting evidence; no new agent-driven reduced-motion trace, screenshot or
separate per-component observation is claimed. This closes Phase 6 acceptance.
Historical statements above that the check was unverified describe the earlier
checkpoints. No code or dependency change was required. The separate UI
organization initiative records this confirmation for its own final gate.
