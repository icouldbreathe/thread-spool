---
title: Package Extraction & Model Refactor Plan
type: plan
initiative: package-extraction
status: in-progress
active_phase: 4
total_phases: 8
issue: null
---

# Package Extraction & Model Refactor Plan

## Status

Active execution plan. Phases 1, 2, and 3 are complete; [Phase 4: V2 Read-Model Migration](phase-04-v2-model.md) is the next planned work.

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
| 1 | **Verification foundation — complete** | Selected Vitest and added mock-backed characterization tests for the current flat-model behavior. Test-only aliases cover the absent host Supabase/Nano Stores modules. Coverage includes root pagination, first-page reply batching, mutations, guest/authenticated form states, and expected errors. Behavior-neutral TypeScript baseline failures are repaired. | No production host-boundary extraction, public API, model, styling, or folder-structure change. | `pnpm test` passes with deterministic host mocks. The production `pnpm build` gate remains blocked on refactor 3. |
| 2 | **Client/UI seam extraction — complete** | Created `src/react/client/` and `src/react/ui/`; moved query keys, React Query hooks, mutations, policy-independent reply batching, and contexts into the client layer. Moved renderers, forms, layout, and CSS into UI. | No backend boundary, v2 model, permission, pagination, or visual-behavior change. | UI imports client contexts/hooks only; the existing 50 ms batcher has the same observable behavior from its new client-layer location. |
| 3 | **Host integration extraction — complete** | Replaced direct Supabase, Nano Stores, and route imports with an injected `CommentApi`/session/sign-in seam (`ThreadSpoolProvider`, `CommentApiContext`, `SessionContext`). GitHub OAuth and email OTP UI were removed from the package per the target library's authentication design; guest posting now only requires a display name. The legacy flat model and `/api/comments` DTO were moved behind a temporary `src/adapters/fetch/createFetchCommentApi.ts` adapter so existing backend behavior remains measurable. | No nested v2 model, viewer policy, optimistic UI, or backend route redesign. | A mock `CommentApi` (used in tests) and the temporary legacy adapter both drive the same client/UI behavior; no published UI source imports host-specific modules; `pnpm build` passes. |
| 4 | **V2 read-model migration** | Introduce `Comment`, `CommentView`, `CommentPage`, stable author identity, MIME-tagged body representations, and page-number query contracts. Convert root/reply reads, cards, lists, and first-page bulk reply results. | No new authorization behavior or optimistic mutation handling. | Root and reply views render exclusively from `CommentView`; numeric navigation and batched first reply pages retain their existing UX. |
| 5 | **V2 policy and action migration** | Add `ViewerCommentPolicy`, session-key refresh, affordance expiry handling, `CommentDraft`, discussion-author badges, and v2 create/edit/delete requests. Retain invalidation/refetch after mutations. | No optimistic rows, client-ID correlation, provider registry, or nested replies. | Ownership/moderation/edit-window behavior comes only from policy plus stable identity; mutations refresh every affected root/reply query family. |
| 6 | **SSR and browser-service hardening** | Isolate draft storage, redirects, scrolling, virtualization, focus, and error-reset behavior behind client-safe effects or integrations. | No styling-contract migration or new authentication flow. | The package imports and renders on the server without browser-global access. |
| 7 | **Styling-contract migration** | Ship package-owned CSS variables/classes, replace host Tailwind token assumptions, and add a standalone themed fixture. | No data/API/model behavior change. | The fixture renders correctly without the host stylesheet or Tailwind semantic tokens. |
| 8 | **Example and release hardening** | Build the Astro/Supabase example adapter, document the v2 adapter contract, add accessibility and integration checks, and prepare versioning/changelog material. | No new framework abstraction or package split. | The example proves a real host integration; the core package remains backend-agnostic. |

The internal layers remain in one published package throughout this roadmap.
Publishing `core`, `react-client`, `react-ui`, or fetch-adapter packages is a
separate product decision after a consumer needs custom rendering.

## First release milestone

Refactor 3 is complete: the React package renders against an injected
`CommentApi` and session key, with no imports from `@/config`,
`@/lib/supabaseClient`, `@/stores/authStore`, or `/api/comments` anywhere in
`src/core/` or `src/react/`. The only remaining `/api/comments` reference is
the isolated, temporary `src/adapters/fetch/createFetchCommentApi.ts` adapter,
which exists to keep the current backend behavior measurable until refactor 4
introduces the v2 read model.
