---
title: Initial Codebase Baseline
type: research
date: 2026-09-23
status: frozen
context: Pre-extraction audit of host imports, component tree, and store dependencies
---

# Codebase Baseline

## Status

Historical current-state snapshot. It is evidence for planning, not an
authoritative specification of the target library.

## Scope

This report analyzes the TypeScript/React codebase without modifying its source
behavior. The project is a Vite-built React component library, but it is not
yet self-contained: its public component imports configuration,
authentication, and global-store modules that are absent from this repository.

## 1. Entry points

| Entry | Role | Evidence |
|---|---|---|
| `src/index.ts` | Package's sole public TypeScript export: `CommentSection`. | `src/index.ts` |
| `src/CommentSection.tsx` | Root UI component; accepts `{ postId: string }`. | `src/CommentSection.tsx` |
| `vite.config.ts` | Library build entry is `src/index.ts`; outputs ESM and UMD bundle names `thread-spool`. | `vite.config.ts` |
| `package.json` | Publishes `dist/thread-spool.js`, `dist/thread-spool.umd.cjs`, declaration file, and `./style.css`. | `package.json` |
| `src/AuthHandler.tsx` | Separate, unexported auth-session synchronization component; nothing in the public entry renders it. | `src/AuthHandler.tsx`, `src/index.ts` |

There is no executable application bootstrap such as `main.tsx`; the host is
expected to render `<CommentSection postId="..."/>`.

## 2. Component hierarchy

```text
CommentSection
|- heading / collapse button
|  |- InfoButton
|  |  `- FloatingPortal tooltip
|  `- IconChevronRight
`- SlideExpand
   |- CommentLoading                 (before client mount)
   `- ErrorBoundary                  (after mount)
      `- QueryProvider
         `- ReplyBatcherProvider
            `- CommentSectionInner
               `- CommentActionProvider
                  |- CommentForm
                  |  `- CommentFormProvider
                  |     |- GitHub sign-in button
                  |     |- SlideExpand
                  |     |  `- OTPForm
                  |     |     `- StatusMessage -> SlideExpand / ErrorMessage / Throbber
                  |     `- SlideExpand
                  |        `- CommentFormInput
                  |           `- StatusMessage
                  `- CommentList
                     |- CommentNav                    (top; and optionally bottom)
                     `- CommentThread (per top-level comment)
                        |- CommentCard
                        |  |- comment header/avatar/icons
                        |  |- SlideExpand -> rendered comment HTML
                        |  |- SlideExpand -> CommentEditForm
                        |  `- SlideExpand -> CommentInlineReplyForm
                        `- CommentReplies             (when `total_replies > 0`)
                           |- collapsed-replies control
                           `- CommentCard per reply
                              `- Virtuoso when more than 10 replies
```

Relevant files: `src/CommentSection.tsx`, `src/components/CommentList.tsx`,
`src/components/CommentThread.tsx`, `src/components/CommentCard.tsx`,
`src/components/CommentReplies.tsx`, and `src/components/form/*.tsx`.

Replies are one level deep in this UI: only top-level comments expose a Reply
action; reply cards do not. Evidence: `src/components/CommentCard.tsx`.

## 3. Context/provider hierarchy

```text
QueryProvider
`- QueryClientProvider
   `- ReplyBatcherProvider
      `- ReplyBatcherContext
         `- CommentActionProvider
            `- CommentActionContext
               `- CommentFormProvider       (inside CommentForm only)
                  `- CommentFormContext
```

| Provider | State/capability supplied | Consumers |
|---|---|---|
| `QueryProvider` | Per-mounted-section TanStack `QueryClient`, retry policy, devtools in development. | React Query hooks indirectly: `usePaginatedComments`, `useInfiniteReplies`, `useSubmitComment`, `useEditComment`. |
| `ReplyBatcherProvider` | Batches first-page reply fetches for multiple parent IDs within 50 ms. | `useInfiniteReplies` through `useReplyBatcher`. |
| `CommentActionProvider` | `postId`, active reply/edit state, highlighted comment ID, and mutation callbacks. | `CommentForm`, `CommentCard`, `CommentThread`, `CommentReplies`, `CommentEditForm`, `CommentInlineReplyForm`. |
| `CommentFormProvider` | Composes comment-input state, auth state, submit mutation, and the form submit callback. | `CommentFormInput`. |

Evidence: `src/CommentSection.tsx`, `src/context/QueryProvider.tsx`,
`src/context/ReplyBatcherContext.tsx`, `src/context/CommentActionContext.tsx`,
and `src/context/CommentFormContext.tsx`.

## 4. Custom hooks and consumers

| Hook | Responsibility | Direct consumers |
|---|---|---|
| `useApiClient` | Fetch wrapper; attaches Supabase bearer token, tracks in-flight requests, aborts on unmount, normalizes HTTP/network errors. | `usePaginatedComments`, `useInfiniteReplies`, `useSubmitComment`, `useEditComment`, `ReplyBatcherProvider`. |
| `usePaginatedComments` | Fetches paged top-level comments. | `CommentList`. |
| `useInfiniteReplies` | Loads replies incrementally; first page uses the batching context. | `CommentReplies`. |
| `useSubmitComment` | Creates comment/reply and invalidates/refetches query cache. | `CommentForm`, `CommentInlineReplyForm`. |
| `useEditComment` | Updates or deletes a comment and invalidates affected caches. | `CommentEditForm`. |
| `useCommentInput` | Manages input/name/email, validation, status state, optional draft persistence. | `CommentForm`, `CommentInlineReplyForm`, `CommentEditForm`. |
| `useAuth` | Reads global user atom and invokes Supabase GitHub, OTP, verification, and sign-out APIs. | `CommentForm`, `OTPForm`, indirectly `useOTP`. |
| `useOTP` | Coordinates OTP modal state and a Promise-based verification request. | `CommentForm`. |
| `useCommentActions` | Reads `CommentActionContext`. | `CommentForm`, `CommentCard`, `CommentThread`, `CommentReplies`, `CommentEditForm`, `CommentInlineReplyForm`. |
| `useCommentForm` | Reads `CommentFormContext`. | `CommentFormInput`. |
| `useReplyBatcher` | Reads `ReplyBatcherContext`. | `useInfiniteReplies`. |

Evidence: `src/hooks/*.ts(x)` and `src/context/*.tsx`.

## 5. Backend/API interactions

The sole application API endpoint is relative: `/api/comments`.
Evidence: `src/utils/api.ts`.

| Operation | Request shape | Callers |
|---|---|---|
| List top-level comments | `GET /api/comments?post_slug&order&page&limit` | `usePaginatedComments`; rendered by `CommentList`. |
| Batch initial reply pages | `GET /api/comments?post_slug&parent_ids=id1,id2&order=asc&limit` | `ReplyBatcherProvider`. |
| Later reply pages | `GET /api/comments?post_slug&parent_id&order=asc&page&limit` | `useInfiniteReplies`. |
| Create comment or reply | `POST /api/comments` with `post_slug`, trimmed `content_markdown`, trimmed `display_name`, and nullable `parent_id`. | `useSubmitComment`. |
| Edit | `PUT /api/comments` with `id`, trimmed `content_markdown`. | `useEditComment`. |
| Delete | `DELETE /api/comments` with `id`. | `useEditComment`. |

The response contract is `Comment`, `CommentApiResponse`, and
`CommentsApiResponse`; comments include both markdown and backend-produced
`content_html`. Evidence: `src/utils/types.ts`, `src/utils/api.ts`.

All requests use JSON headers. When Supabase has an access token, the API
client adds `Authorization: Bearer <token>`. Evidence:
`src/hooks/useApiClient.ts`. The server therefore owns authorization, comment
rendering/sanitization, pagination, and the authoritative edit/delete policy.

## 6. Authentication flow

1. A host-rendered `AuthHandler` obtains the existing Supabase session and
   subscribes to auth changes, placing `session.user` in `$user`. On sign-in it
   may scroll to `#comments`. Evidence: `src/AuthHandler.tsx`.
2. `useAuth` reads `$user` and derives the redirect target from
   `window.location`. Evidence: `src/hooks/useAuth.ts`.
3. GitHub sign-in stores `redirectAfterLogin` in local storage, then calls
   `supabase.auth.signInWithOAuth({ provider: "github" })`. Evidence:
   `src/hooks/useAuth.ts`, `src/components/form/CommentForm.tsx`.
4. Unauthenticated email submission uses `supabase.auth.signInWithOtp`, with
   name-related user metadata. `useOTP` opens `OTPForm` and waits for its
   result. Evidence: `src/hooks/useAuth.ts`, `src/hooks/useOTP.tsx`,
   `src/components/form/OTPForm.tsx`.
5. `OTPForm` calls `supabase.auth.verifyOtp({ token, type: "email", email })`;
   success resolves the pending OTP flow. Evidence: `src/hooks/useAuth.ts`,
   `src/components/form/OTPForm.tsx`.
6. The API client independently obtains the Supabase session token before each
   request. Evidence: `src/hooks/useApiClient.ts`.
7. UI edit eligibility is optimistic/client-side: comment owner within 15
   minutes or configured GitHub admin. The backend must still enforce this.
   Evidence: `src/components/CommentCard.tsx`, `src/utils/config.ts`.

Important integration gap: `AuthHandler` is not exported or rendered by
`CommentSection`; a consuming application must render it separately or
otherwise update `$user`. Evidence: `src/AuthHandler.tsx`, `src/index.ts`.

## 7. Global state

| State | Storage | Scope |
|---|---|---|
| Authenticated user | External Nano Stores atom `$user`. | Application-global, provided by missing `@/stores/authStore`. |
| Server comments and mutations | TanStack Query cache. | One `QueryClient` per mounted `CommentSection`, because the provider is inside the component. |
| Reply request queue / resolver maps | React refs in `ReplyBatcherProvider`. | Per comment-section instance. |
| Current page, order, collapse status, active action, reply target, highlight | React state in `CommentSection` / `CommentSectionInner` / `CommentThread`. | Per mounted component/tree. |
| Form values and messages | Local React state. | Per form instance. |
| Draft and post-login target | `localStorage` keys `commentDraft` and `redirectAfterLogin`. | Browser origin-wide; draft is not keyed by post or user. |

Evidence: `src/CommentSection.tsx`, `src/context/ReplyBatcherContext.tsx`,
`src/context/QueryProvider.tsx`, `src/hooks/useCommentInput.ts`,
`src/hooks/useAuth.ts`, and `src/AuthHandler.tsx`.

## 8. Browser-only assumptions

- `useAuth` accesses `window.location` during hook execution, so any component
  using it is not SSR-safe without client-only rendering.
  (`src/hooks/useAuth.ts`)
- Authentication and drafts depend on `localStorage`. (`src/AuthHandler.tsx`,
  `src/hooks/useAuth.ts`, `src/hooks/useCommentInput.ts`,
  `src/hooks/useSubmitComment.ts`)
- UI behavior uses `document`, `navigator.onLine`, `window.location.reload`,
  `scrollIntoView`, `requestAnimationFrame`, timers, `DOMException`, and
  browser `fetch`/`AbortController`. (`src/AuthHandler.tsx`,
  `src/CommentSection.tsx`, `src/components/SlideExpand.tsx`,
  `src/components/CommentNav.tsx`, `src/hooks/useApiClient.ts`,
  `src/utils/errors.ts`)
- `FloatingPortal`, `Virtuoso` with `useWindowScroll`, native focus/blur, and
  `inert` all require DOM-capable runtime behavior.
  (`src/components/InfoButton.tsx`, `src/components/CommentReplies.tsx`,
  `src/components/SlideExpand.tsx`)
- `CommentSection` intentionally defers rendering providers and API-fetching
  descendants until a client-side mount effect completes.
  (`src/CommentSection.tsx`)

## 9. External dependencies

| Dependency | Usage | Evidence |
|---|---|---|
| `react`, `react-dom` | React component/runtime peers. `react-dom` is declared but not directly imported. | `package.json`, all `.tsx` files |
| `@tanstack/react-query` | Query cache, fetching, mutations, invalidation. | `src/context/QueryProvider.tsx`, `src/hooks/useCommentsQuery.ts`, `src/hooks/useSubmitComment.ts`, `src/hooks/useEditComment.ts` |
| `@tanstack/react-query-devtools` | Development-only query inspector. | `src/context/QueryProvider.tsx` |
| `@supabase/supabase-js` | `User` typing and host Supabase auth client API. | `src/hooks/useAuth.ts`, `src/hooks/useApiClient.ts`, `src/context/CommentFormContext.tsx` |
| `@nanostores/react` | Reads host `$user` atom. | `src/hooks/useAuth.ts`, `src/hooks/useCommentInput.ts`, `src/components/CommentCard.tsx`, `src/components/form/CommentInlineReplyForm.tsx` |
| `@floating-ui/react` | Information tooltip positioning and interactions. | `src/components/InfoButton.tsx` |
| `react-virtuoso` | Lazily loaded reply virtualization after 10 replies. | `src/components/CommentReplies.tsx` |
| `react-error-boundary` | Top-level comments UI error boundary. | `src/CommentSection.tsx` |

Build/tooling dependencies are Vite, React Vite plugin, TypeScript, ESLint,
and dependency-cruiser. Evidence: `package.json`, `vite.config.ts`,
`.dependency-cruiser.cjs`.

## 10. Astro/application-specific dependencies

There is no direct `astro` package import or Astro configuration in this
repository. The coupling is instead to modules and conventions from the former
host application:

| Coupling | Usage | Evidence |
|---|---|---|
| `@/config` / `SITE.comments` | Comment limits, anonymous-post policy, admin names, pagination/reply limits. This file is absent here. | `src/utils/config.ts`, `src/components/form/CommentInlineReplyForm.tsx` |
| `@/lib/supabaseClient` | Supplies configured Supabase client. This file is absent here. | `src/AuthHandler.tsx`, `src/hooks/useAuth.ts`, `src/hooks/useApiClient.ts` |
| `@/stores/authStore` | Supplies application-global Nano Stores `$user`. This file is absent here. | `src/AuthHandler.tsx`, `src/hooks/useAuth.ts`, `src/hooks/useCommentInput.ts`, `src/components/CommentCard.tsx`, `src/components/form/CommentInlineReplyForm.tsx` |
| `@/...` alias convention | TypeScript maps `@/*` to `src/*`, but Vite has no corresponding `resolve.alias`; several aliases resolve to missing files. | `tsconfig.app.json`, `vite.config.ts`, affected files above |
| Relative `/api/comments` route | Assumes the host serves a comments endpoint at its origin, commonly an Astro route but not inherently Astro-specific. | `src/utils/api.ts`, API hooks |
| Tailwind/application design tokens | Markup relies on utilities and semantic classes such as `text-foreground`, `bg-muted`, `text-accent`, and `app-prose-comments`; `src/styles.css` is empty. | `src/**/*.tsx`, `src/styles.css` |

The latest commit message, "migrate comment section from astro," is consistent
with these leftover host seams. Git history shows the migrated files were
added together; the required config/store/client modules were not included.

## 11. Dependency cycles

No source-level circular dependency is evident in the current module graph.
The repository includes dependency-cruiser's `no-circular` rule and a generated
graph, but the installed CLI was unavailable in this working tree, so the graph
could not be regenerated. Evidence: `/.dependency-cruiser.cjs`,
`/dependency-graph.svg`.

The apparent near-cycle around forms is type-only and acyclic:

```text
CommentForm -> CommentFormContext
CommentFormContext --type-only-> useCommentInput / useSubmitComment / useAuth
```

Those hooks do not import `CommentForm` or `CommentFormContext`.
Evidence: `src/components/form/CommentForm.tsx`,
`src/context/CommentFormContext.tsx`, `src/hooks/*.ts(x)`.

The graph contains unresolved host imports, not cycles: `@/config`,
`@/lib/supabaseClient`, and `@/stores/authStore`. Evidence:
`src/utils/config.ts`, `src/hooks/useAuth.ts`, `src/hooks/useApiClient.ts`,
`src/AuthHandler.tsx`.

## 12. Proposed independent-package boundary

The appropriate package boundary is a framework-neutral threaded-comment UI
plus explicit adapters, rather than bundling the former Astro app's
configuration, Supabase instance, API route assumptions, or application-wide
user store.

### Package-owned code

Include:

- Public `<CommentSection>` and all presentational components.
- `Comment`, API response, configuration, error, validation, layout, and time
  types/utilities.
- Local interaction state, comment/reply query keys, reply batching, editing
  UI, pagination, OTP UI, and styling.
- A package-local query provider, or allow an injected host `QueryClient` or
  provider.
- The local icons and `InfoButton`; they are currently in `src/components`
  despite alias imports.

Sources: `src/CommentSection.tsx`, `src/components/**`, `src/context/**`,
`src/hooks/useCommentsQuery.ts`, `src/hooks/useSubmitComment.ts`,
`src/hooks/useEditComment.ts`, `src/utils/**`.

### Host-provided adapter contract

Inject these dependencies through component props or a single
`ThreadSpoolProvider`:

```ts
type ThreadSpoolConfig = {
  maxPostLength: number;
  maxNameLength: number;
  allowAnonymous: boolean;
  commentsPerPage: number;
  repliesLimit: number;
  editTimeLimitMinutes: number;
  adminUsernames: readonly string[];
};

type CommentApi = {
  listTopLevel(args: {
    postId: string;
    order: "asc" | "desc";
    page: number;
    limit: number;
    signal?: AbortSignal;
  }): Promise<CommentsApiResponse>;
  listReplies(args: {
    postId: string;
    parentIds?: string[];
    parentId?: string;
    page?: number;
    limit: number;
    signal?: AbortSignal;
  }): Promise<CommentsApiResponse>;
  create(args: {
    postId: string;
    content: string;
    displayName: string;
    parentId?: string | null;
  }): Promise<CommentApiResponse>;
  update(args: { id: string; content: string }): Promise<CommentApiResponse>;
  remove(args: { id: string }): Promise<void>;
};

type AuthAdapter = {
  user: UserLike | null;
  signInWithGitHub(): Promise<void>;
  requestEmailOtp(name: string, email: string): Promise<void>;
  verifyEmailOtp(token: string, email: string): Promise<void>;
  signOut(): Promise<void>;
};
```

This removes direct dependencies on `@/config`, `@/lib/supabaseClient`, and
`@/stores/authStore`, while preserving Supabase as an optional host
implementation rather than a required UI dependency. Relevant current seams:
`src/utils/config.ts`, `src/hooks/useApiClient.ts`, `src/hooks/useAuth.ts`,
`src/AuthHandler.tsx`.

The package should also define its styling contract: either ship complete CSS
with stable class names/CSS variables, or explicitly document Tailwind
semantic-token requirements. The current `./style.css` export points at an
empty `src/styles.css`, while components require host Tailwind classes.
Evidence: `package.json`, `src/styles.css`, `src/components/**/*.tsx`.

Finally, keep host integration separate: an Astro-specific wrapper can own the
`/api/comments` route, construct the Supabase client, render session
synchronization, supply the adapter, and mount the independent React package
client-side.
