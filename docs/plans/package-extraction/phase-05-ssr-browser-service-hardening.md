---
title: Phase 5 - SSR and Browser-Service Hardening
type: phase-brief
initiative: package-extraction
phase: 5
status: completed
depends_on:
  - "phase-04-v2-model"
---

# Phase 5 Execution Brief: SSR and Browser-Service Hardening

## Status

Complete. Phases 1 through 4 were complete when this phase began; the phase
opened with the node-environment SSR suite and has since landed its
implementation, verification, and documentation changes.

Known limitation carried out of this phase: the UMD artifact's
browser-global branch does not resolve the JSX runtime, because no React
distribution exposes one as a browser global. The CommonJS and AMD branches
— the consumption modes `package.json` actually declares — resolve it
correctly. `pnpm build` emits `MISSING_GLOBAL_NAME` for `react/jsx-runtime`
by design; see the comment in `vite.config.ts`. Closing this properly
requires a second build pass that inlines the JSX runtime for the UMD
target only, which is deferred to a later phase.

## Authority

This is the execution brief for phase 5. It implements the SSR and
browser-service requirements of the
[Target Library Architecture](../../architecture/target-library.md) within the
boundaries of the
[Integration Contract](../../architecture/integration-contract.md); it does
not redefine them. Where this brief and the architecture document disagree
(draft persistence), this brief's decision is recorded in
[Implementation decisions](#implementation-decisions) and the architecture
document is amended to match.

## Depends on

- [Target Library Architecture](../../architecture/target-library.md)
- [Integration Contract](../../architecture/integration-contract.md)
- [Package Extraction Plan](plan.md)

## Non-goals

- Styling-contract migration (strategic refactor 6).
- New authentication flows or provider-specific auth code.
- A public "browser integrations" API or a `DraftStorage` adapter.
- An `onErrorReset` provider prop (phase 7 candidate).
- An `initialViewerPolicy` provider prop (phase 7 candidate).
- Query-key builder exports (phase 7 candidate).

## Purpose and scope

Make the completion gate from the
[Package Extraction Plan](plan.md) true and mechanically verifiable:

> The package imports and renders on the server without browser-global
> access.

Today that gate is not verifiable. The repository's only SSR test
(`src/react/ssr.test.tsx`, untracked work-in-progress) runs under the global
jsdom Vitest environment, where `window`, `document`, and `localStorage` all
exist, so it proves nothing about server safety. `test/setup.ts` additionally
calls `localStorage.clear()` in `afterEach`, which crashes
node-environment tests.

This phase isolates the remaining browser-service paths — draft storage,
error reset, virtualization, and content rendering — in client-safe effects,
client-safe integrations, or their removal, and adds a node-environment test
suite that makes the gate a mechanical check.

## Current state

Browser-global audit, verified with node-environment `renderToString`
probes and source inspection:

| Concern | Location | State |
|---|---|---|
| Draft storage | `useCommentInput.ts`, `useSubmitComment.ts` | In effects/callbacks, guarded. Hard-coupled to `localStorage` with a single global key `"commentDraft"` shared across discussions. |
| Error reset | `ThreadSpool.tsx` | `window.location.reload()` in the ErrorBoundary `onReset`. Event-driven, but a hard browser coupling with no host alternative. |
| Virtualization | `CommentReplies.tsx` | `React.lazy(react-virtuoso)` with no `<Suspense>` boundary. The lazy import throws under node-environment SSR and is a latent client crash when more than ten loaded replies are shown. |
| Scrolling | `CommentNav.tsx` | `scrollIntoView` inside click handlers. Already client-safe. |
| Focus and animation | `SlideExpand.tsx` | `document.activeElement` and `requestAnimationFrame` inside effects. Already client-safe. |
| Offline check | Legacy fetch adapter | `navigator.onLine` guarded by `typeof window !== "undefined"`. Already SSR-safe. |
| Portals and devtools | `InfoButton.tsx`, `QueryProvider.tsx` | Proven SSR-safe by node-environment probes. |

The full `<ThreadSpool>` tree renders without crashing under
node-environment `renderToString`, but `ThreadSpoolView` gates all content
behind an `isMounted` flag set in an effect. The server output is therefore
always a loading skeleton, and content SSR is impossible even with a
pre-seeded `QueryClient`.

## Work items

1. **Node-environment SSR test foundation.** Guard `localStorage.clear()` in
   `test/setup.ts` so node-environment tests can run. Replace the untracked
   `src/react/ssr.test.tsx` WIP with `test/ssr.test.tsx` under
   `// @vitest-environment node` (the shared `test/` home; `tsc -b` and
   ESLint are extended to cover `test/`): package entry
   import under node; full `<ThreadSpool>` render with an unseeded cache
   asserting the skeleton markup; full `<ThreadSpool>` render with the cache
   seeded via `prefetchThreadSpoolQueries` asserting real comment markup in
   the server output; subtree renders for `CommentForm`,
   `CommentList`/`CommentNav`/`CommentCard`, the plain-`<ul>` reply list, and
   `InfoButton`. In a node environment any render-time `window`,
   `document`, or `localStorage` access throws by construction; the suite
   itself is the gate.
2. **Remove the `isMounted` gate.** `ThreadSpoolView` renders content from
   query state instead of a mount flag: unseeded renders the skeleton from
   `isLoading`; seeded renders real content. The default flow is
   behavior-unchanged, and the first client fetch starts earlier because the
   hooks exist on the first client render instead of post-mount.
3. **Drafts.** Add `ThreadSpoolConfig.draftsEnabled?: boolean` (default
   `true`, via `THREAD_SPOOL_DEFAULTS`). A new internal helper
   `src/react/client/drafts.ts` (`readDraft`/`writeDraft`/`clearDraft`) is
   the single home for the `typeof window` guard and try/catch hardening
   (blocked or quota-failing storage degrades to a silent no-op). The
   storage key is scoped per discussion
   (`thread-spool:draft:<discussionId>`). `useCommentInput` and
   `useSubmitComment` use the helper instead of raw `localStorage`.
4. **Error reset.** Replace `window.location.reload()` in the ErrorBoundary
   `onReset` with `queryClient.refetchQueries` on `["comments", discussionId]`,
   `["replies", discussionId]`, and the `viewerPolicy` query, so the reset
   re-renders with refetched data. (`invalidateQueries` — the original
   wording — is a no-op here: at reset time the errored subtree is
   unmounted, so no active observers exist to refetch, and the remounted
   observer re-throws the stored error with `retryOnMount=false`;
   `refetchQueries` starts the fetch directly regardless of observers.)
   No reload, no new public API. Accepted
   limitation: a genuine code bug re-throws on retry and the boundary
   re-catches — no worse than the reload ever was.
5. **Remove `react-virtuoso`.** Drop the dependency and the lazy import;
   the reply list always renders the plain `<ul>`. This also removes the
   last `React.lazy`-without-`<Suspense>` hazard in the package.
6. **`prefetchThreadSpoolQueries` helper.** New
   `src/react/client/ssr/prefetchThreadSpool.ts`, exported from
   `src/index.ts`:
   `prefetchThreadSpoolQueries(queryClient, { adapter, discussionId, sessionKey }): Promise<void>`.
   It seeds the root page-one query, the `viewerPolicy` query, and the first
   reply pages (via `listFirstRepliesBatch`) using the package's private
   keys and the exact key/option shapes the hooks use. The host SSR recipe
   becomes: create a `QueryClient`, `await prefetchThreadSpoolQueries(...)`,
   `renderToString`, `dehydrate`, and hydrate the client with the same
   state.
7. **Docs and gate.** README SSR section (content-SSR recipe,
   skeleton-without-seeding, `draftsEnabled`). Mark this brief and
   `plan.md` complete. Run `pnpm verify`, then `pnpm build`, and run a
   node-environment `renderToString` against the built dist — the gate
   concerns the published artifact, not source.

Execution order: 1 → 2 → 6 → 3, 4, 5 → 7. Items 3, 4, and 5 are independent
small commits once the test foundation exists.

## Implementation decisions

- **No `DraftStorage` adapter.** The architecture document suggested one,
  but plain `localStorage` is the correct default after hydration, and the
  only real host need is to opt out. `draftsEnabled` (default `true`) plus
  an internal guarded helper satisfies "draft persistence optional" without
  a new public interface. `target-library.md` is amended to match.
- **`localStorage`, not `sessionStorage`.** `sessionStorage` dies with the
  tab: an accidental close or browser crash silently loses the draft, which
  is worse than a stale draft that one keystroke removes. Browser session
  and authentication session are different things, so `localStorage` also
  keeps a draft intact across sign-in.
- **Per-discussion draft key.** The current single global key
  `"commentDraft"` leaks drafts across discussions; the key is scoped to
  the discussion.
- **No `onErrorReset` prop.** Resetting the boundary and refetching the
  affected query families replaces the destructive full-page reload. A
  host-side reset hook is a phase 7 candidate, not a phase 5 requirement.
- **No `initialViewerPolicy` prop.** `prefetchThreadSpoolQueries` seeds the
  `viewerPolicy` query, which covers the flash-free affordance case without
  a new prop. The convenience prop remains a phase 7 candidate.
- **No public browser-integrations API.** The node-environment test suite
  (detection) plus the guarded client-layer draft helper (hardening) are
  the regression guards. A general browser-services facade would be an
  accidental abstraction over four APIs, three of which need no guarding
  because they run only in effects and event handlers.
- **Remove `react-virtuoso` instead of hardening it.** The virtualization
  switch at more than ten loaded replies is disconnected from
  `repliesPerPage` (default 3); the `<ul>` to `<Virtuoso>` type change
  remounts the entire reply subtree when the threshold is crossed;
  `useWindowScroll` virtualizes a nested list against the page window; and
  unmounted virtualized cards silently destroy local state (in-progress
  edit forms). "Load more replies" pagination already governs list growth.
  Re-adding virtualization is a non-breaking change, and the future
  `react-client`/`react-ui` split is where a host with that need would
  supply its own rendering.
- **`prefetchThreadSpoolQueries` over exported query-key builders.** Hosts
  must warm the package's query cache for content SSR. Exporting key-shape
  builders would turn the host into a cache operator and leak
  package-private keys; a package-owned prefetch helper keeps the keys
  private, encodes exactly the queries the hooks run, and is the standard
  TanStack Query SSR recipe specialized to this package. Data must live in
  the query cache (not props) because the invalidation/refetch mutation
  strategy only reaches cache-resident data.

## Validation plan

- `pnpm verify` (tests, `tsc -b`, eslint) passes.
- `pnpm build` passes and the dist imports under node.
- Node-environment `renderToString` against the built bundle succeeds,
  including the content-SSR path seeded by `prefetchThreadSpoolQueries`.
- The node-environment SSR suite covers: the package entry import, an
  unseeded full render, a seeded full render, and the form, list,
  navigation, card, reply-list, and portal subtrees.
- Existing regression behavior is preserved: default render flow, draft
  save/restore per discussion, draft clear on successful post, and
  mutation invalidation.

## Strategic placement

This brief governs phase 5 of the
[Package Extraction Plan](plan.md). It begins after the v2 model and policy
migration (phase 4) and before the styling-contract migration (phase 6).
Phases 6 and 7 consume the seams this phase defines: `draftsEnabled`
settles the configuration surface, and the node-environment suite becomes
the regression gate for styling and release work.
