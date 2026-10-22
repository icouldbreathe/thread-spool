---
title: Target Library Architecture
type: architecture
status: target
updated: 2026-10-01
---

# Target Library Architecture

## Status

Current and normative target architecture.

## Authority

This document defines the target source layers, package boundaries,
configuration, SSR, styling, and dependency policy. The API integration
details live in [Integration Contract](integration-contract.md); delivery
sequencing lives in the [Package Extraction Plan](../plans/package-extraction/plan.md).

## Depends on

- [Decision 0001: Comment Model v2](../decisions/0001-comment-model-v2.md)

## Goal

Turn Thread Spool into an open-source React comments library whose UI is
independent of any backend, authentication provider, state store, Astro
application, or host-specific Tailwind configuration.

The current package should become a framework-neutral React UI with explicit,
typed integration adapters. Astro, Supabase, API routes, Nano Stores, and
site configuration should remain in an example/integration project rather
than in published package source.

## Target architecture

```text
src/core/                      Domain types, validation, API contracts
src/react/client/              ThreadSpoolAdapter, React Query hooks, mutations, policy
src/react/ui/                  Components, forms, layout, CSS
src/adapters/fetch/            Optional REST/fetch ThreadSpoolAdapter implementation
examples/astro-supabase        Current host integration and reference backend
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

These are current host-app seams in `src/utils/config.ts`,
`src/hooks/useApiClient.ts`, `src/hooks/useAuth.ts`, `src/AuthHandler.tsx`,
and imports of `@/stores/authStore`.

The UI receives a configured API integration and minimal session signals. See
the [Integration Contract](integration-contract.md) for the complete
`ThreadSpoolAdapter`, provider props, reply-batching behavior, and legacy adapter
boundary.

## Layer responsibilities

| Layer | Owns | Must not import |
|---|---|---|
| `src/core/` | Normalized domain types, validation, API/error contracts, query-key helpers. | React, DOM APIs, Supabase, Astro, fetch. |
| `src/react/client/` | `ThreadSpoolAdapter` context, React Query hooks, pagination, first-page reply batching, mutations, policy refresh, and query-key helpers. | UI components, Astro, Supabase, Nano Stores, host aliases, hard-coded API paths. |
| `src/react/ui/` | Components, forms, layout, accessibility, and CSS. | Backend APIs, Supabase, Nano Stores, route details, and React Query internals. |
| `src/adapters/fetch/` | Optional adapter from a documented REST protocol to `ThreadSpoolAdapter`, including auth-header callback. | React UI internals and Supabase-specific APIs. |
| `examples/astro-supabase` | Astro endpoint, Supabase client/session handling, OAuth/OTP UX, adapter construction, Tailwind theme mapping. | No direct imports into published package source. |

## Authentication design

Move the existing Supabase-specific auth flow out of the UI:

- `src/hooks/useAuth.ts`
- `src/hooks/useOTP.tsx`
- `src/components/form/OTPForm.tsx`
- `src/AuthHandler.tsx`

The package should support three generic states:

| State | UI behavior |
|---|---|
| Authenticated | Show user identity, allow posting/editing according to backend policy, offer host-provided sign-out action. |
| Anonymous allowed | Show name input and allow posting without an auth action. |
| Authentication required | Disable submission or show a generic sign-in button that calls the host-provided `onSignIn`. |

GitHub OAuth and OTP remain host implementation details. This permits
Supabase, Auth.js, Clerk, Firebase, Cognito, custom sessions, or no
authentication.

The backend remains authoritative for create, edit, delete, ownership, admin
rights, rate limits, and anonymous-comment policy. The current client-side
edit check in `src/components/CommentCard.tsx` should become a UX hint based on
server-provided permissions, not an authorization mechanism.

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

For comment rendering, select one explicit trust model:

1. Return raw Markdown and require a consumer-supplied
   `renderCommentContent(markdown)` function; or
2. Return sanitized HTML, document the sanitization requirement, and provide a
   render override.

The current `dangerouslySetInnerHTML` in `src/components/CommentCard.tsx`
makes backend sanitization a critical security boundary.

## Configuration

Replace the absent host `SITE.comments` dependency with provider configuration:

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
  without virtualization.

A node-environment SSR test suite (strategic refactor 5) renders the
package with `react-dom/server` without DOM globals and is the regression
gate for this section. This supports Astro, Next.js, Remix, Vite, and
client-only React applications.

### Content SSR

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

The current UI relies on host Tailwind semantic tokens such as
`text-foreground`, `bg-muted`, `text-accent`, and `app-prose-comments`, while
the exported `src/styles.css` is empty.

Ship complete package CSS using stable CSS variables:

```css
--thread-spool-background
--thread-spool-foreground
--thread-spool-muted
--thread-spool-border
--thread-spool-accent
--thread-spool-error
```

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

Avoid requiring a consuming application to use Tailwind.

## Dependency policy

Use `react` and `react-dom` as peer dependencies. Consider making
`@tanstack/react-query` a peer dependency too, avoiding duplicate query
runtimes in host applications.

Keep these as internal or optional implementation details:

- `@floating-ui/react`
- `react-error-boundary`

Remove mandatory runtime dependencies on:

- `@supabase/supabase-js`
- `@nanostores/react`

Supabase should be an optional adapter/example integration.
