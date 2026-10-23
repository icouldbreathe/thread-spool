---
title: Package Extraction & Model Refactor Plan
type: plan
initiative: package-extraction
status: in-progress
active_phase: null
total_phases: 7
issue: null
---

# Package Extraction & Model Refactor Plan

## Status

Phases 1 through 6 are complete. Phase 6's final reduced-motion browser gate was
accepted through the user's manual check on 2026-10-22, recorded separately in
the [Phase 6 acceptance record](phase-06-styling-contract-migration.md#manual-reduced-motion-acceptance--2026-10-22).
Prior tests, TypeScript, ESLint, build, consumer and ordinary browser checks pass.

The separate [UI area organization initiative](../ui-area-organization/plan.md)
is also complete. It is not an eighth phase of this roadmap. Phase 7 is next and
has not started; no phase is currently active. The overall roadmap remains
`status: in-progress` with `total_phases: 7`.

The [workspace consolidation](../workspace-consumer/plan.md) relocates the library
to `packages/thread-spool/` and its private development/test app to `apps/consumer/`.
Phase 7 should consume the library public exports from the repository-root
`examples/astro-supabase/` integration; it does not create another published package.

## Authority

This document defines delivery order, explicit non-goals, dependencies, and
completion gates. It does not override approved decisions or architecture
contracts.

## Depends on

- [Decision 0001: Comment Model v2](../../decisions/0001-comment-model-v2.md)
- [Target Library Architecture](../../architecture/target-library.md)
- [Integration Contract](../../architecture/integration-contract.md)

## Refactor phases

Each refactor is independently reviewable, buildable, and releasable. Do not
combine its non-goals with implementation merely because the same files will
eventually change again.

| # | Strategic refactor | Scope | Explicit non-goals | Completion gate |
|---|---|---|---|---|
| 1 | **Verification foundation — complete** | Selected Vitest and added mock-backed characterization tests for the current flat-model behavior. Test-only aliases covered the absent host Supabase/Nano Stores modules (removed in refactor 3). Coverage includes root pagination, first-page reply batching, mutations, guest/authenticated form states, and expected errors. Behavior-neutral TypeScript baseline failures are repaired. | No production host-boundary extraction, public API, model, styling, or folder-structure change. | `pnpm test` passes with deterministic host mocks. The production `pnpm build` gate remains blocked on refactor 3. |
| 2 | **Client/UI seam extraction — complete** | Created `src/react/client/` and `src/react/ui/`; moved query keys, React Query hooks, mutations, policy-independent reply batching, and contexts into the client layer. Moved renderers, forms, layout, and CSS into UI. | No backend boundary, v2 model, permission, pagination, or visual-behavior change. | UI imports client contexts/hooks only; the existing 50 ms batcher has the same observable behavior from its new client-layer location. |
| 3 | **Host integration extraction — complete** | Replaced direct Supabase, Nano Stores, and route imports with an injected `ThreadSpoolAdapter`/session/sign-in seam (`ThreadSpoolProvider`, `ThreadSpoolAdapterContext`, `SessionContext`). GitHub OAuth and email OTP UI were removed from the package per the target library's authentication design; guest posting now only requires a display name. The legacy flat model and `/api/comments` DTO were moved behind a temporary `src/adapters/fetch/createLegacyThreadSpoolAdapter.ts` adapter so existing backend behavior remains measurable. | No nested v2 model, viewer policy, optimistic UI, or backend route redesign. | A mock `ThreadSpoolAdapter` (used in tests) and the temporary legacy adapter both drive the same client/UI behavior; no published UI source imports host-specific modules; `pnpm build` passes. |
| 4 | **V2 model and policy migration — complete** | Introduce `Comment`, `CommentView`, `CommentPage`, `ViewerCommentPolicy`, `CommentCreateDraft`, `CommentUpdateDraft`, stable author identity, MIME-tagged body representations, and page-number query contracts. Add session-key refresh, affordance expiry handling, discussion-author badges, and v2 create/edit/delete requests. Convert root/reply reads, cards, lists, first-page bulk reply results, and actions. Retain invalidation/refetch after mutations. | No optimistic rows, client-ID correlation, provider registry, or nested replies. | Root and reply views render exclusively from `CommentView`; ownership/moderation/edit-window behavior comes only from policy plus stable identity; numeric navigation and batched first reply pages retain their existing UX; mutations refresh every affected root/reply query family. |
| 5 | **SSR and browser-service hardening — complete** | Add a node-environment SSR test suite that makes the gate mechanically verifiable. Remove the `isMounted` content gate so the server renders content from a seeded query cache. Add `draftsEnabled` with a guarded per-discussion local-storage draft helper. Replace the error-boundary full-page reload with a refetch of the affected query families. Remove `react-virtuoso`; reply lists render as plain markup. Add the `prefetchThreadSpoolQueries` host-side content-SSR helper. | No styling-contract migration or new authentication flow. | The package imports and renders on the server without browser-global access, verified by node-environment `renderToString` including against the built dist. |
| 6 | **Styling architecture — complete** | Define the visual vocabulary, CSS ownership, cascade, layout geometry, and customization contract; validate a comment/reply/form vertical slice; apply the system throughout, migrate internal authoring to CSS Modules, and ship complete package CSS. | No data/API/model behavior change, generic utility framework, or unrelated visual redesign. | A standalone fixture proves coherent default styling, independent per-instance themes, predictable host overrides, accessible states, and responsive layouts without host styles or Tailwind. Reduced-motion browser acceptance is recorded from the user’s manual check. |
| 7 | **Example and release hardening** | Build the Astro/Supabase example adapter, document the v2 adapter contract, add accessibility and integration checks, and prepare versioning/changelog material. | No new framework abstraction or package split. | The example proves a real host integration; the core package remains backend-agnostic. |

The internal layers remain in one published package throughout this roadmap.
Publishing `core`, `react-client`, `react-ui`, or fetch-adapter packages is a
separate product decision after a consumer needs custom rendering.

## First release milestone

Refactor 4 is complete: the React package renders against an injected
`ThreadSpoolAdapter` and session key, fully utilizing the v2 nested comment model,
`ViewerCommentPolicy`, and typed `CommentView` and `CommentPage` structures.
It successfully integrates session-keyed policy refresh, stable author identities,
and affordance resolution. The legacy flat models and legacy API payloads
have been fully isolated or replaced.
