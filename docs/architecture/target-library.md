---
title: Target Library Architecture
type: architecture
status: target
updated: "2026-10-24"
---

# Target Library Architecture

## Status

Current and normative target architecture.

## Authority

This document defines the target source layers, package boundaries,
configuration, SSR, styling, and dependency policy. The API integration
details live in [Integration Contract](integration-contract.md).

## Depends on

- [ADR-0002: Comment domain and content](../decisions/0002-comment-domain-and-content.md)
- [ADR-0003: Viewer policy and authority](../decisions/0003-viewer-policy-and-authority.md)
- [ADR-0004: Pagination, replies and mutations](../decisions/0004-pagination-replies-and-mutations.md)
- [Comment model and behavior contract](comment-model.md)
- [ADR-0005: Host integration and layering](../decisions/0005-host-integration-and-layering.md)
- [ADR-0006: Prefetch and initial state](../decisions/0006-prefetch-and-initial-state.md) (implementation pending)
- [ADR-0007: Styling and customization](../decisions/0007-styling-and-customization.md)
- [ADR-0008: Package delivery](../decisions/0008-package-delivery.md)
- [ADR-0009: Consumer and archive verification](../decisions/0009-consumer-and-archive-verification.md)
- [ADR-0010: Draft persistence](../decisions/0010-draft-persistence.md)

## Goal

Turn Thread Spool into an open-source React comments library whose UI is
independent of any backend, authentication provider, state store, Astro
application, or host-specific Tailwind configuration.

The current package should become a framework-neutral React UI with explicit,
typed integration adapters. Astro, Supabase, API routes, Nano Stores, and
site configuration remain host-owned. Complete extraction by integrating the
standalone package into the original host, `davidcio-me`
(`icouldbreathe/davidcio-me`), through built public exports. Host-owned integration
remains outside the published library; a separate reference example is optional.

## Target architecture

```text
package.json                   Private workspace orchestration
packages/thread-spool/         The only published package
apps/consumer/                 Private built-package development/test app
```

The following `src/`, `test/`, `dist/` and build-config paths are relative to
`packages/thread-spool/`. The original host lives in its own repository.

```text
src/core/                      Domain types, validation, API contracts
src/react/client/              ThreadSpoolAdapter, React Query hooks, mutations, policy
src/react/ui/                  Components, forms, layout, CSS
src/adapters/fetch/            Optional REST/fetch ThreadSpoolAdapter implementation
```

The first release remains one installable React package. The source layers are
separated now so a future custom UI can reuse the client behavior without
depending on Thread Spool's supplied components. Publish separate packages
only when a real consumer needs that path:

```text
@thread-spool/core          Domain types and pure utilities
@thread-spool/react-client  Query, mutation, pagination, and policy behavior
@thread-spool/react-ui      Thread Spool's supplied React interface
@thread-spool/fetch-adapter Optional REST/fetch implementation
@thread-spool/react         Convenience package re-exporting client and UI
```

The crucial integration boundary is a framework-neutral `ThreadSpoolAdapter`; the
host also supplies a session key and optional sign-in callback.

## Boundary decisions

The React package must not know about:

- `SITE.comments`
- `/api/comments`
- Supabase client or session types
- GitHub OAuth or email OTP mechanics
- Nano Stores or `$user`
- Astro routes or client directives
- The host's Tailwind token names

The host seams were removed from published React source during package
extraction. Host configuration, authentication, and route handling enter through
the adapter and session props; legacy transport details remain in
`src/adapters/fetch/`.

The UI receives a configured API integration and minimal session signals. See
the [Integration Contract](integration-contract.md) for the complete
`ThreadSpoolAdapter`, provider props, reply-batching behavior, and legacy adapter
boundary.

## Layer responsibilities

| Layer | Owns | Must not import |
|---|---|---|
| `src/core/` | Normalized domain types, validation, API/error contracts. | React, DOM APIs, Supabase, Astro, fetch. |
| `src/react/client/` | `ThreadSpoolAdapter` context, React Query hooks, pagination, first-page reply batching, mutations, policy refresh, and query-key helpers. | UI components, Astro, Supabase, Nano Stores, host aliases, hard-coded API paths. |
| `src/react/ui/` | Components, forms, layout, accessibility, and CSS. | Backend APIs, Supabase, Nano Stores, route details, and React Query internals. |
| `src/adapters/fetch/` | Optional adapter from a documented REST protocol to `ThreadSpoolAdapter`, including auth-header callback. | React UI internals and Supabase-specific APIs. |
| Original host `davidcio-me` | Astro endpoint, Supabase client/session handling, OAuth/OTP UX, adapter construction, Tailwind theme mapping. | No direct imports into published package source. |

## Authentication design

Supabase-specific authentication has been extracted from the UI. The host owns
OAuth, OTP, redirects, and session handling. The package supports three generic
states:

| State | UI behavior |
|---|---|
| Authenticated | Show user identity, allow posting/editing according to backend policy, offer host-provided sign-out action. |
| Anonymous allowed | Show name input and allow posting without an auth action. |
| Authentication required | Disable submission or show a generic sign-in button that calls the host-provided `onSignIn`. |

GitHub OAuth and OTP remain host implementation details. This permits
Supabase, Auth.js, Clerk, Firebase, Cognito, custom sessions, or no
authentication.

The backend remains authoritative for create, edit, delete, ownership, admin
rights, rate limits, and anonymous-comment policy. Client edit/delete affordances
are UI hints computed from public comment data and the session-scoped
`ViewerCommentPolicy`; they do not authorize mutations.

## Backend contract

The current API convention is an optional REST profile:

| Operation | Current request |
|---|---|
| List top-level comments | `GET /api/comments?post_slug&order&page&limit` |
| Batch initial reply pages | `GET /api/comments?post_slug&parent_ids=id1,id2&order=asc&limit` |
| Later reply pages | `GET /api/comments?post_slug&parent_id&order=asc&page&limit` |
| Create comment or reply | `POST /api/comments` |
| Edit | `PUT /api/comments` |
| Delete | `DELETE /api/comments` |

The React package must use `ThreadSpoolAdapter`, not this route shape. The fetch
adapter can translate this REST profile into that interface.

The backend should return normalized `CommentView` data and the
session-scoped `ViewerCommentPolicy`. The React package computes edit and
delete affordances from those values; the backend remains authoritative for
every mutation.

Comment rendering follows [ADR-0002](../decisions/0002-comment-domain-and-content.md)
and the [model contract](comment-model.md#core-model):
`body.source` retains editable content, and optional `body.rendered` contains
backend-sanitized HTML. When rendered content is absent, the contract requires
displaying the source as plain text. Hosts can replace presentation through
`components.CommentContent`; there is no `renderCommentContent` callback API.
Backend sanitization remains authoritative for rendered HTML.

## Configuration

Provider configuration supplies package behavior independently of host config:

```ts
export type ThreadSpoolConfig = {
  allowAnonymous: boolean;
  /** MIME type submitted with drafts. Defaults to "text/markdown". */
  inputMimeType?: CommentMimeType;
  commentsPerPage?: number;
  repliesPerPage?: number;
  maxCommentLength?: number;
  maxDisplayNameLength?: number;
  /** Persist in-progress form input to browser storage. Defaults to `true`. */
  draftsEnabled?: boolean;
  /** How long (in ms) to cache the viewer policy before refetching. Default is 5 minutes. */
  policyCacheTimeMs?: number;
};
```

Use package defaults for visual and pagination choices. `allowAnonymous`
controls whether the guest form is shown; the server remains authoritative for
whether any individual submission succeeds. `inputMimeType` controls what MIME
type the form sets on draft bodies; the default is `"text/markdown"`, but hosts
using plain-text backends should set it to `"text/plain"`.

`adminUsernames` and `editWindowMinutes` are removed. Moderation capability and
the edit window are server-authoritative values delivered in `ViewerCommentPolicy`.

`draftsEnabled` (default `true`) controls whether in-progress form input is
persisted to browser storage. The storage key is scoped per discussion,
persistence is a no-op on the server and when storage is unavailable, and no
public storage adapter is exposed.

**Future extension**: a `maxReplyDepth` config field is planned to allow hosts
to enable multi-level threading. The `Comment.parentId` model is already
depth-agnostic; the depth constraint is currently enforced at the UI and query
layer (1-level for v1). Adding `maxReplyDepth` is a UI and query concern that
requires no model changes.

## State ownership

Keep local React state for:

- Collapsed section, page, order, active reply/edit form, reply expansion, and
  highlights.
- Form values, validation messages, and temporary success states.
- Reply-batching queue and resolver maps.

Keep React Query for server state:

- Comment/reply data.
- Mutation lifecycle and cache invalidation.
- Package-owned query keys (`["comments", discussionId, ...]`,
  `["replies", discussionId, parentId]`, and `["viewerPolicy", sessionKey]`),
  avoiding host cache collisions.

Support both standalone and host-managed query clients. The library provides a convenience overload for the single-discussion case where the main component instantiates its own provider:

```tsx
// Convenience: self-contained (creates its own provider/query client)
<ThreadSpool adapter={adapter} sessionKey={sessionKey} discussionId={slug} />

// Full control: shared provider at layout/app level
<ThreadSpoolProvider
  adapter={adapter}
  sessionKey={sessionKey}
  queryClient={queryClient} // optional
>
  <ThreadSpool discussionId={slug} />
</ThreadSpoolProvider>
```

Do not use an application-global Nano Stores atom inside the package.

The UI layer consumes client contexts and hooks rather than calling
`ThreadSpoolAdapter` or TanStack Query directly. This is the internal seam that lets a
future `@thread-spool/react-client` support custom renderers without requiring
the supplied `@thread-spool/react-ui` components.

## SSR and browser support

The library is safe to import and render during SSR:

- Do not read `window`, `document`, `localStorage`, or `navigator` during
  module evaluation or render.
- Browser reads live in effects or event handlers and are guarded with
  `typeof window !== "undefined"`.
- Draft persistence is opt-out through `draftsEnabled` (default `true`);
  the implementation uses browser local storage scoped per discussion and
  is a no-op on the server and when storage is unavailable. No public
  storage adapter is exposed.
- Keep sign-in redirects and post-login scrolling as host concerns.
- Floating portals, focus behavior, and animations are isolated in
  client-safe components and effects. Reply lists render as plain markup
  with explicit incremental loading. The former threshold-based virtualization
  remounted cards and lost unfinished local form state; page-window scrolling
  also mismatched the nested list. Revisit virtualization for a demonstrated
  performance need.

A node-environment SSR test suite renders the
package with `react-dom/server` without DOM globals and is the regression
gate for this section. This supports Astro, Next.js, Remix, Vite, and
client-only React applications.

### Content SSR

The recipe below describes the shipped interface. Approved
[ADR-0006](../decisions/0006-prefetch-and-initial-state.md) requires a follow-up
that replaces host-supplied QueryClient integration with framework-neutral
Thread Spool prefetch/state and internal cache initialization. That refactor is
pending; the proposed function/prop names are not available exports. This is an
explicit implementation transition, not a second supported SSR interface.

Without a seeded cache, the server renders a loading skeleton and the
client fetches on mount. For content SSR, the host warms the package's
query cache on the server before rendering:

```tsx
import { QueryClient } from "@tanstack/react-query";
import { prefetchThreadSpoolQueries, ThreadSpool } from "@icouldbreathe/thread-spool";

const queryClient = new QueryClient();
await prefetchThreadSpoolQueries(queryClient, {
  adapter,
  discussionId: slug,
  sessionKey,
});
// renderToString(<ThreadSpool discussionId={slug} adapter={adapter} sessionKey={sessionKey} queryClient={queryClient} />)
// dehydrate(queryClient) → pass to the client → hydrate
```

`prefetchThreadSpoolQueries` seeds the root page-one query, the
`viewerPolicy` query, and the first reply pages, so the server output
contains real comment markup and viewer affordances. The host must hydrate
the client with the same dehydrated state; without seeding, both sides
render the same skeleton, which is hydration-safe.

`getViewerCommentPolicy` is otherwise resolved client-side under the
current contract: it is called after the React tree mounts and the host
session is available. Prefetching the `viewerPolicy` query covers the
server-side resolution case, so an `initialViewerPolicy?` provider prop is
not required; it remains a candidate for a future release if a host
demonstrates the need.

## Styling contract

The presentation layer owns a complete styling system: its visual vocabulary,
layout, component styles, interactive states, and rendered-content typography.
Design it around those responsibilities. The completed styling migration replaced
the original Tailwind utility strings with package-owned CSS and CSS Modules.
A consuming application must not need a CSS framework, host reset, semantic
tokens, or selectors targeting package internals to render the default UI.

### Ownership and cascade

`src/react/ui/styles.css` is the global stylesheet entry for theme defaults,
scoped baseline, and shared control motion. Presentation components are grouped
under `discussion/`, `comments/` (with `card/` and `thread/` subareas), `forms/`,
`navigation/`, `feedback/`, and `primitives/`. Area/subarea CSS Modules live next
to the components they serve. Rendered HTML has a separate prose module under
`comments/card/`. Only the primitives module may be shared across areas for
icon controls and visually hidden text; other style reuse uses components or
root tokens. `styles/` holds layer order, theme, baseline and shared control
transitions. Components import explicit files without area barrels or legacy
forwarders.

`DiscussionView` owns root registration, heading IDs, collapse, reset and visual
wrappers, receiving discussion content as children. Error-boundary reset wiring
uses the internal client hook `useDiscussionReset`; query-family refetch
operations stay in the client layer. Reset refetches directly because fallback
content has unmounted the query observers; observer-dependent invalidation alone
can leave the cached error unchanged. `ThreadSpool.tsx` retains
public assembly, session/data orchestration, page/sort state and client provider
ordering. Comments may depend on forms, navigation, feedback and primitives;
forms depend on feedback and primitives; discussion depends on feedback and
primitives. Navigation and feedback may depend on primitives. Primitives depend
only on presentation context/types/utils and external UI dependencies. Within
comments, list assembles threads and threads render cards. Cards may use the
leaf thread-line drawing module, which must not import card or list components.
Loading stays independent of card/thread components and their CSS.

Components import their modules directly. The published package extracts all of
these sources into one complete `style.css` artifact through its existing
`./style.css` export. Consumers do not need CSS Modules tooling.

Scope package styles under `.thread-spool-root`, including overlays belonging to
that instance. Use short, descriptive local classes in CSS Modules and semantic
state attributes. Keep package-prefixed global classes only for the five stable
hooks below; compose these with module classes and host classes. Keep selectors
low in specificity; use `:where()` for ancestor
scoping, native attributes such as `disabled` and `aria-expanded` for existing
semantics, and explicit data attributes for other visual states. Do not rebuild
a generic utility system or style unrelated host elements.

Declare package cascade layers in the order `thread-spool.theme`,
`thread-spool.base`, `thread-spool.components`. Put theme defaults in the first,
the scoped baseline in the second, and all component, prose, feedback, and motion
rules in the third. Every module imports the shared layer-order declaration
before declaring its component layer, so module evaluation order cannot change
layer precedence. Component motion and reduced-motion overrides stay with their
owning module. Normal unlayered host CSS can override package styles without
`!important`, regardless of stylesheet load order. Hosts using their own layers
must place their override layer after the package layers. Class string order is
not a cascade mechanism. The baseline provides sizing, control inheritance, and
intentional element resets without a global reset or blanket `all: unset`.

### Theme and customization

Expose these public theme inputs on each root:

```css
--thread-spool-background
--thread-spool-foreground
--thread-spool-muted
--thread-spool-border
--thread-spool-accent
--thread-spool-error
```

These are theme inputs, not the entire internal design vocabulary. Private
`--_thread-spool-*` variables may express semantic roles such as secondary text,
subtle surfaces, focus rings, disabled controls, and thread lines, as well as
shared spacing, type, radius, and motion values. Derive colors from the public
inputs where appropriate and declare derived variables on the root so they
resolve separately for each instance. Internal variables and selectors are not
supported host customization APIs. Add public inputs only for a demonstrated
consumer need and document them in this contract first.

Expose stable `.thread-spool-root`, `.thread-spool-comment`,
`.thread-spool-form`, `.thread-spool-reply`, and `.thread-spool-prose` hooks.
Also expose targeted customization points:

```ts
type ThreadSpoolClassNames = {
  root?: string;
  comment?: string;
  form?: string;
  reply?: string;
};

type ThreadSpoolComponents = {
  Avatar?: React.ComponentType<AvatarProps>;
  CommentContent?: React.ComponentType<CommentContentProps>;
  SignInPrompt?: React.ComponentType<SignInPromptProps>;
};
```

`classNames` and `components` are props on `ThreadSpool`, available in both its
self-contained and externally provided client-context modes. Their types and
context belong to the presentation layer; they do not extend the React-free
`ThreadSpoolConfig` or client provider. Custom classes supplement package classes.
Overrides receive the relevant data/callback and package class name.

`classNames.form` targets each actual create/edit/reply `<form>`, not a wrapper
or sign-in block; `classNames.reply` targets each reply `<li>`. `Avatar` replaces
the full comment-author avatar branch for guest and authenticated authors,
excluding the signed-in form viewer image, whose data has no comment-author
identity. `CommentContent` owns the body element with the composed prose class;
`SignInPrompt` owns the complete sign-in block. Replacements must forward their
provided class string and preserve relevant callbacks and semantics.

Portals remain within their instance's theme scope. Multiple instances with
different root variables must style independently, including tooltips. Avoid
body-level theme duplication and package-owned clipping ancestors around overlays.
Mount a portal only after its instance root is attached; an empty ref must not
fall back to the body. Dismiss overlays when their trigger becomes hidden or
inert. Heading, form, label, description and status IDs must remain SSR-stable,
distinct across instances, and correctly paired in either provider mode.

### Layout and preservation

CSS owns static layout, responsive adaptation, and visual state. Inline styles
are reserved for runtime positioning, measured values, and behavior-driven
parameters. Review avatar, indentation, and SVG thread-line geometry together;
any values shared with JavaScript must have one explicit source of truth rather
than parallel CSS and TypeScript constants.

Preserve comment behavior, accessibility semantics, and the recognizable interface.
Spacing, type relationships, breakpoints, and presentational wrappers may change
intentionally to establish a coherent system. Update this contract for supported
presentation changes and verify them in the built consumer. It must prove
default rendering, supported overrides, keyboard focus, narrow containers, long
content, and reduced motion, independently of host styles or Tailwind. Layout
responds to the assigned container width: long names and URLs wrap, code blocks
scroll locally, and overflow must not be hidden to mask layout defects.

Reduced motion suppresses collapse/chevron/color transitions and skeleton pulse,
freezes the text spinner, and makes pagination scrolling instant. Cleanup,
focus, message dwell, and mount/unmount behavior retain their lifecycle paths
when visual motion is suppressed.

## Package delivery

Publish one `@icouldbreathe/thread-spool` package with a public root entry and
`@icouldbreathe/thread-spool/style.css`. Source organization and generated CSS
Module names are private. Preserve the root's runtime exports and public types
when changing build tooling.

The tsdown build emits ESM only as `dist/index.js`, bundled declarations and
one `style.css`. There is no CJS, UMD, AMD or browser-global artifact.
[ADR-0008](../decisions/0008-package-delivery.md) records the delivery rationale.
Any `require()` interoperability depends on the consumer runtime's `require(esm)`
support and applicable export resolution; the package exposes no require
condition and makes no compatibility promise for it. The tested Node SSR minimum
is 22.0.0; the development toolchain separately requires Node 24.15+.
Build syntax floors are Chrome/Edge 124, Firefox 125 and Safari 17.4; these fixed
targets do not imply that every historical browser/peer combination was tested.

Package delivery must meet these requirements:

- The root exposes `types` and one ESM `import` condition, without a require
  condition. Keep `dist/index.js`, `dist/index.d.ts` and `dist/style.css`
  consistent with their manifest targets; validate the archive with publint.
- Keep `react`, `react-dom`, and their runtime subpaths, including
  `react/jsx-runtime` and `react/jsx-dev-runtime`, external in the ESM output.
  The package must use the host's React runtime. React Query is also an external
  peer under the dependency policy below.
- Ship declarations for the public API that resolve for ESM consumers under
  bundler and NodeNext module resolution. No source aliases, missing
  relative targets, or source CSS imports may leak into declarations.
- Emit one complete static stylesheet through `./style.css`, including all
  global and module styles, the declared cascade layers, five stable class
  hooks, and six theme inputs. Consumers import it explicitly and require no
  CSS Modules tooling. Generated class names may change; JS and CSS must agree.
- The built ESM entry must load and render with `react-dom/server` without
  browser globals or a CSS loader. Keep the stylesheet a separate consumer import.
- The packed archive must include every export target and its dependencies
  within `dist/`, without relying on repository source or aliases.

Declaration bundling, output layout, and CSS processing tools are implementation
choices subject to these requirements. Source tests alone do not validate this
contract; use the [package verification guidance](../../DEVELOPMENT.md#package-verification)
for the current checks. Use standard TypeScript, ESLint, Vitest, Playwright,
publint and attw commands, plus an independent archive installation in CI.
Custom emitted-code/CSS parsers, file allowlists and lockfile graph comparisons
are not required; behaviour remains covered by source, SSR and browser tests.

## Dependency policy

This section records the shipped manifest. Approved
[ADR-0006](../decisions/0006-prefetch-and-initial-state.md) and
[ADR-0008](../decisions/0008-package-delivery.md) require moving React Query to
an ordinary internal dependency when the public QueryClient interface is
removed. That dependency transition is pending implementation.

Use `react`, `react-dom`, and `@tanstack/react-query` as peer dependencies,
externalized from the ESM output. React Query is part of the public host-supplied
QueryClient and SSR integration, with peer range `^5.102.8`; simple usage can continue
creating a package-owned QueryClient without host provider configuration.

React Query Devtools are consumer devDependencies, loaded and rendered only in
development using its existing QueryClient through the `client` prop. They are
absent from published source and production consumer output. The consumer
imports built public exports and owns the shared workspace/archive integration
checks; there is no separate playground or source-development application.

Keep these as internal or optional implementation details:

- `@floating-ui/react`
- `react-error-boundary`

Remove mandatory runtime dependencies on:

- `@supabase/supabase-js`
- `@nanostores/react`

Supabase should be an optional adapter/example integration.
