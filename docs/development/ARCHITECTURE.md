---
title: Architecture overview
type: architecture
---

# Architecture overview

This is the code map for the library, its private development/verification apps, and the host boundary.
See the [development guide](../../DEVELOPMENT.md) for task routing and
[CONTRIBUTING.md](../../CONTRIBUTING.md#documentation-authority) for document authority.

## Workspace

| Location | Responsibility |
| --- | --- |
| [Root manifest](../../package.json) | Private workspace orchestration |
| [packages/thread-spool/](../../packages/thread-spool/) | The published library and source tests |
| [packages/mock-adapter/](../../packages/mock-adapter/README.md) | Private in-memory adapter and Markdown renderer shared by the workbench and the docs site demo |
| [examples/supabase/](../../examples/supabase/README.md) | Private runnable backend integration and its database test |
| [apps/workbench/](../../apps/workbench/README.md) | Source-based Storybook component stories, discussion playground and fixture checks |
| [apps/consumer/](../../apps/consumer/README.md) | Minimal public-export consumer owning type, SSR, browser and archive verification |

The [mock adapter](../../packages/mock-adapter/src/adapter.ts) and its internal
[store](../../packages/mock-adapter/src/store.ts) own the in-memory backend, seed
helpers and Markdown rendering, independently of React and Storybook. It ships as
source and the library never imports it. The workbench's
[fixture runtime](../../apps/workbench/src/fixture/runtime.ts) composes that adapter
with its own datasets, viewers and request simulation (latency, holds and failures)
through the adapter's `run` hook. Its fixture tests live in the workbench. Library
source tests use local adapter mocks and data; they do not import the workbench or
the mock adapter.
Its [React harness](../../apps/workbench/src/discussion/DiscussionHarness.tsx)
coordinates runtime/provider lifetimes; [story files](../../apps/workbench/src/discussion/stories/)
supply editable settings, Actions observation and scripted recovery interactions.
Stories separate exploration, inspectable states/errors and complete recovery flows.
Error stories stop at the failure for manual inspection; recovery stories reuse
that preparation and verify retries. Built-in messages are the default, with
explicit custom-message and unknown-error examples. The loading state holds
abortable fixture requests. The playground retains a data reset action. Data setup/reset replaces the
runtime and provider together, while viewer, appearance, latency and library
configuration updates retain that lifetime. Storybook supplies the development
shell and component stories. Workbench-only Vite and TypeScript aliases resolve library source and share its provider contexts; they apply to the mock adapter's source too.

The consumer imports only built package exports and public CSS. It owns small,
explicit verification data/adapters and its Vite production build, independently
of the workbench fixture and the mock adapter, so that CI can install it with only
the packed library archive. Public browser checks run against that build; CI also
copies this app outside the workspace and installs the actual library archive.

One installable React package contains the source layers below. The host lives
outside the library; this map does not claim adoption by a particular host.
[ADR-0030](decisions/0030-shared-mock-adapter-package.md) records the
workspace and verification responsibilities, and [package delivery](reference/package-delivery.md)
describes the output.

## Layer responsibilities

Within core, `models/` owns canonical data schemas, including creation/update
drafts, and their inferred types.
Named modules such as `adapter.ts`, `config.ts` and `session.ts` own handwritten
behavioral contracts. `policy.ts` owns affordance calculations and their contract;
`types/index.ts` is the type-only export index, and `utils/` holds small
framework-neutral helpers such as `commentNode.ts` and `time.ts`. Runtime model validation is
available through the optional schema entry and remains adapter-owned. Core modules
the UI loads at runtime, such as `policy.ts` and the helpers in `utils/`, import
models as types only, so the root entry does not load Zod.

Source paths below are relative to `packages/thread-spool/`.
[ADR-0014](decisions/0014-host-integration-and-layering.md#decision) governs
these responsibilities and dependency constraints.

| Layer | Owns | Must not import |
| --- | --- | --- |
| [src/core/](../../packages/thread-spool/src/core/) | Framework-neutral domain types, validation, defaults, policy and adapter/error contracts | React, DOM APIs or network transport logic |
| [src/react/client/](../../packages/thread-spool/src/react/client/) | Adapter/session contexts, React Query hooks, root/reply collections, local reveal, mutations and viewer refresh | UI components or host-specific integration |
| [src/react/ui/](../../packages/thread-spool/src/react/ui/) | Components, form state and workflows, layout, accessibility and styles | Backend APIs, transport details or React Query internals; consumes client hooks/contexts |
| [src/transport/](../../packages/thread-spool/src/transport/) | Shared HTTP failure defaults and error normalization | React UI or host-specific backend protocols |

The existing library lint command enforces static import restrictions between
these layers, including type imports and re-exports. Client code cannot import
the `ThreadSpool` assembly; client and UI modules cannot import through
the package entry point. Core also rejects direct browser and transport globals.
These checks cover the source's alias and relative path conventions, not full
dependency resolution, dynamic imports, `require` calls, or aliased/`globalThis`
access to browser globals.

[ThreadSpoolProvider.tsx](../../packages/thread-spool/src/react/ThreadSpoolProvider.tsx)
composes configuration, adapter, session and query providers. Configuration resolution
and `useThreadSpoolConfig` live in [ThreadSpoolConfigContext](../../packages/thread-spool/src/react/client/context/ThreadSpoolConfigContext.tsx).
The framework-neutral [session contract](../../packages/thread-spool/src/core/session.ts)
is shared by both public integration modes and supplied through SessionContext.
An omitted session resolves to one stable anonymous value. Session object updates
preserve the adapter/query-provider lifetime and viewer-independent comments.

[ThreadSpool.tsx](../../packages/thread-spool/src/react/ThreadSpool.tsx) selects
self-contained or surrounding ThreadSpoolProvider context and supplies presentation
configuration. It renders an internal [Discussion](../../packages/thread-spool/src/react/ui/discussion/Discussion.tsx)
with only the discussion ID and host-supplied discussion owner. Discussion owns
page/sort, highlights, the named section and render-error boundary.
It is keyed by discussion ID beneath stable presentation and client providers:
local UI resets while configuration and the provider cache survive. The root
stylesheet is [colocated with Discussion](../../packages/thread-spool/src/react/ui/discussion/Discussion.module.css).
Query recovery stays in the [client reset hook](../../packages/thread-spool/src/react/client/hooks/useDiscussionReset.ts),
which accepts the discussion ID explicitly and does not require discussion identity or interaction context.

The internal [DiscussionProvider](../../packages/thread-spool/src/react/client/context/DiscussionContext.tsx)
supplies discussion ID and owner metadata to client hooks and UI consumers.
The UI [DiscussionInteractionProvider](../../packages/thread-spool/src/react/ui/discussion/DiscussionInteractionContext.tsx)
supplies highlights and `onCommentCreated`. Both providers distribute values;
Discussion owns that state. Each comment card owns its inline reply/edit/delete
selection, so forms on different comments stay open without broadcasting selection
updates.
Client query/mutation hooks read only discussion identity and do not depend on UI
interaction state. The metadata value remains stable during local interaction changes.

Core owns the public `ThreadSpoolError` meanings and optional safe message contract.
Adapters interpret backend failures; the React client owns retries, mutation state and
request diagnostics while forwarding original failures. UI owns standard wording,
contextual fallbacks and placement through its private
[message resolver](../../packages/thread-spool/src/react/ui/feedback/errorMessages.ts).
The host owns authentication recovery and translation of custom message strings.
Local validators retain their existing English input messages; dynamic localization
is not implemented. See [operation failures](reference/integration.md#operation-failures).

## Presentation dependencies

UI areas are discussion, comments (card and thread subareas), forms, session,
navigation, feedback and primitives. Discussion assembles forms and the comment feed.
Comments use forms, navigation, feedback and primitives.
Forms arrange session controls and use feedback and primitives. Session UI reads
session and presentation contexts and uses primitives. The root assembly uses feedback and primitives; navigation and feedback
use primitives. Primitives use presentation types/utils. The comment feed assembles
threads, which render cards. A thread item owns the two-track grid — the gutter
holding the avatar and the line, and the content after the column gap — and cards
and their headers repeat the same template so each lays out on its own. Every replies-list row
spans its owner's tracks: React decides which strokes the row draws
(`data-thread-draw`), and the stylesheet draws exactly those as CSS stems and
elbows. There is no feed-wide drawing module and no measurement dependency.
Loading is independent of card/thread components and their CSS.

[Composer](../../packages/thread-spool/src/react/ui/forms/Composer.tsx)
places the session row and the root comment form, and holds no form logic. For
the viewer's avatar shade, it passes the session row their account id from the
viewer.
[SessionControls](../../packages/thread-spool/src/react/ui/session/SessionControls.tsx)
reads session state for identity and host sign-in/out callbacks, including the
replaceable sign-in prompt. The colocated [useCreateForm](../../packages/thread-spool/src/react/ui/forms/create/useCreateForm.ts)
hook owns the create-comment logic the root comment form and the reply form share:
draft, validation, submission and feedback. Given a parent comment and a close
callback it serves the reply form; without them it serves the root comment form. It
reads the session user for guest fields and the author payload, and decides whether the
name field shows, whether guests may post, and whether the discussion lock or the
viewer's permissions shut the form.
Each comment form follows one rule: a wired form pairs a hook with a props-only
view named for the wired form plus `View`. The wired form calls the hook, reads the
presentation and configuration it needs, and passes the result to the view. The views
([RootCommentFormView](../../packages/thread-spool/src/react/ui/forms/create/RootCommentFormView.tsx),
[ReplyFormView](../../packages/thread-spool/src/react/ui/forms/create/ReplyFormView.tsx) and
[EditFormView](../../packages/thread-spool/src/react/ui/forms/edit/EditFormView.tsx))
require no client providers and draw the layout from props; the root comment form's
accepts a header slot so its caller controls placement without moving authentication
into the form. The wired forms are
[RootCommentForm](../../packages/thread-spool/src/react/ui/forms/create/RootCommentForm.tsx) and
[ReplyForm](../../packages/thread-spool/src/react/ui/forms/create/ReplyForm.tsx), which use
`useCreateForm`, and [EditForm](../../packages/thread-spool/src/react/ui/forms/edit/EditForm.tsx),
which uses [useEditForm](../../packages/thread-spool/src/react/ui/forms/edit/useEditForm.ts)
for the input, the save and the close callback.
The `forms/` folder splits by role: `layout/` holds the shared form layout and the input state behind it, `controls/` the fields and help button it draws, `create/` the forms that post a new comment, `edit/` the edit form and `delete/` the delete confirmation. `Composer` and the shared stylesheet sit at the top.
What differs between the forms stays in each view: labels, placeholders, the name
field's autocomplete, the commit button and what is dismissible. The one rule for the
name field, disabled with a sign-in placeholder when guests cannot post, is
[guestNameOptions](../../packages/thread-spool/src/react/ui/forms/layout/guestNameOptions.ts).
Root comment, reply and edit forms render through [CommentFormLayout](../../packages/thread-spool/src/react/ui/forms/layout/CommentFormLayout.tsx):
optional header and guest name, the body field, and one bar with any help
button, the failure message, character count, Cancel and the form's commit
button. The layout owns no draft or write. A form given `onCancel` is
dismissible: it shows Cancel and stays open, and Escape cancels it only while its
caller marks it pristine. A form without one (the root comment form) rests as a single
line until focused or holding a draft.
UI-specific hooks stay beside the components they support. Root comment, reply and edit
forms share [useCommentInput](../../packages/thread-spool/src/react/ui/forms/layout/useCommentInput.ts)
for field values and validation feedback, with an independent state instance per
form. Pure validation rules remain in core; session integration, queries and
mutations remain in the client layer. All three forms share the body field and
layout; root comment and reply forms also share the guest-name field.
Card footers consume whether a form is open plus reply/edit/delete events; card
composition retains policy, deletion, form selection and focus return.

Area CSS Modules sit beside components; prose has its own card module. Shared
primitives provide transitions, loading indicators, the boxed button, the default
avatar and visually hidden text. Shared styles hold layers, theme and baseline. See the
[styling guide](guides/styling-guide.md) for authoring and the
[styling reference](reference/styling.md) for supported customization under
[ADR-0023](decisions/0023-theme-tokens-colour-schemes-and-avatar-shades.md).

## Host boundary

Under [ADR-0014](decisions/0014-host-integration-and-layering.md#decision), the
host owns runtime integration, authentication providers/tokens, routes,
redirects and session lifecycle. The framework-neutral `ThreadSpoolAdapter`
and session props form the seam. React layers contain no Supabase, Astro,
Nano Stores, host configuration or fixed endpoint integration. Concrete backend configuration belongs to the host integration example.
See [integration](reference/integration.md) for adapter and session behavior.

## Backend authority

[ADR-0027](decisions/0027-session-user-and-backend-viewer-permissions.md#decision) reserves
identity validation, ownership, moderation, edit windows, thread rules,
anonymous submissions and rate limits to the backend. Client checks only
control UI affordances. [ADR-0021](decisions/0021-comment-domain-content-and-author-accounts.md#content-and-transport)
reserves rendered-content sanitization to the backend. The
[comment-model reference](reference/comment-model.md) describes content and viewer permissions.

## State ownership

Core values are framework-neutral. React Query holds server comments/replies,
the viewer, mutation lifecycle and discussion-wide invalidation. Each mounted provider owns
one exact adapter instance and a stable internal client; sections within it
share its cache. Separate providers are isolated, and backend scope changes require a keyed remount. Server rendering
produces a skeleton and comments load in the browser. Local React state holds
page/sort, reply expansion, active forms, highlights, inputs, validation and
success messages. Reply hooks keep visible counts, pending targets and feedback local while
sharing fetch-size-scoped parent collections. Root responses own their direct
previews; first expansion starts a separate parent sequence without seeding. Inactive reply queries
use normal five-minute browser retention, without automatic reconstruction
after expiry; active observers retain their pages. Changing a section's
discussion ID remounts its full local subtree, including reply expansion/error state,
forms and reveal state; its provider and query cache survive. Returning to a prior
ID starts fresh local interaction state. Ordinary same-ID rerenders preserve it.
The host owns whole-discussion visibility. Inline forms and status messages mount
and unmount directly, so hiding is the host's job and the library adds no implicit
Activity boundary. No application-global Nano Stores atom provides library state.

[Integration](reference/integration.md#provider-and-section-props) describes
query-client ownership in both provider modes. [Rendering](reference/rendering.md)
describes SSR, browser effects, recovery and in-memory unfinished input. The respective
rationale is in [ADR-0014](decisions/0014-host-integration-and-layering.md),
[ADR-0011](decisions/0011-internal-cache-and-browser-loading.md), and
[ADR-0012](decisions/0012-in-memory-comment-input.md).

## Comment collection cutover

[ADR-0024](decisions/0024-comment-collections-mutation-consistency-and-write-results.md) governs
bounded numbered roots with direct previews and explicit oldest-first parent
reads. [Root queries](../../packages/thread-spool/src/react/client/hooks/useRootComments.ts)
and [reply collections](../../packages/thread-spool/src/react/client/hooks/useReplies.ts)
replace the old hook/batcher. The recursive thread renderer separates actual
depth from capped indentation and renders tombstones structurally.

The controlled consumer implements the contract deterministically. The legacy
REST adapter is retired; the library ships the interface, models and shared
transport helper, with concrete integrations owned by hosts/examples.

## Supabase example

[examples/supabase](../../examples/supabase/README.md) is a private runnable app.
It owns the concrete SDK adapter, cancellation and error translation, along with
its client. Its whole backend is one migration under `supabase/`: a table, a view
and the access rules that let guests read and post directly. The app uses only public library exports. It is not a
generic Supabase adapter or a separately published package.

The controlled consumer remains the deterministic proof and independent archive
consumer. Example checks cover lint, types and build; the database test is an
explicit opt-in. The core/UI package has no
Supabase dependency. Server rendering uses the
[loading skeleton](reference/rendering.md#server-rendering-and-hydration), and
comments load in the browser.
