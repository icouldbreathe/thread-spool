---
title: "v2 Extensibility Analysis and Integration Patterns"
type: "research"
date: "2026-09-28"
status: "frozen"
context: "Analysis of the v2 target architecture's ability to support future features, resolving host integration patterns, and finalizing core API naming."
---

# Extensibility Analysis and Integration Patterns

This document records the findings of an architectural stress-test conducted before commencing Phase 4 of the package extraction. The v2 target architecture was tested against 20 potential future features (likes, mentions, real-time, moderation tools) to identify gaps, solidify integration patterns, and finalize naming.

## 1. Extensibility Stress Test

The `ThreadSpoolAdapter` (formerly `CommentApi`) and `CommentView` contracts successfully accommodate most future features without breaking layer boundaries.

- **Fits as-is:** Custom auth, rate limiting, plain-text backends (using `inputMimeType` and optional `rendered`), markdown editors (via component slots).
- **Additive extensions:** Reactions, reporting, pinning, quoting, notifications. These require additive fields to `CommentView` or new methods on `ThreadSpoolAdapter`.
- **Breaking changes addressed:** `sortOrder: "asc" | "desc"` was too narrow for server-computed rankings. It was renamed to `sortBy: "newest" | "oldest" | (string & {})` in the phase 4 plan before publication.
- **Significant gaps (Real-time):** The request/response model is incompatible with live/streaming comments. Adding real-time will require a deliberate `subscribe?` method design (a new ADR) when the time comes.

## 2. Plugin and Capability Pattern

As features like `@mentions` or reactions are added, the `ThreadSpoolAdapter` interface risks becoming a kitchen sink of unrelated methods.

We evaluated four patterns and selected **Capability Sub-interfaces**:

```ts
interface ThreadSpoolAdapter {
  // Core CRUD — always required
  list(...): Promise<CommentPage>;
  
  // Optional capabilities — present if feature is enabled
  reactions?: ReactionsCapability;
  mentions?: MentionsCapability;
}
```

This keeps integration to a single object, allows clean adapter-level opt-ins, and is fully type-safe. A full plugin registry was rejected because these features primarily introduce API methods, not custom UI slots.

## 3. Host ↔ Library Communication Patterns

When a host needs to push context into the library (e.g., interactive quoting of article text), three patterns cover the space:

1. **Reactive Props (`context?`):** Idiomatic and SSR-safe. Best for persistent state the host holds.
2. **Event Callbacks (`onSignIn`, `onCommentCreated`):** Best for library-to-host event notifications.
3. **Imperative Ref Handles:** Should be reserved strictly for fire-and-forget events (e.g., "scroll to form") that have no clean state equivalent.

## 4. Policy vs. Per-Object Permissions

The industry standard for GraphQL/REST comment APIs is to embed binary affordance flags on every object (`viewerCanEdit: boolean`). 

Thread Spool deliberately rejects this in favor of a session-scoped **`ViewerCommentPolicy`**.

### Why session-scoped policy?
- **Cacheability:** If `CommentView` payloads exclude viewer-specific data, the JSON response is strictly public. User A and User B receive the exact same page payload, allowing aggressive CDN and Edge caching.
- **Client Computation:** The UI computes affordances locally (`now - createdAt < policy.editWindowSeconds`). The server remains authoritative and simply rejects invalid mutations.

### Naming Rationale
The name `ViewerCommentPolicy` was chosen over `Permissions` or `Capabilities` because it includes constraints (like `editWindowSeconds`), not just binary flags. The `Viewer` prefix explicitly documents that the object represents one specific user's session rules.

## 5. Host Integration and SSR

- **Astro Integration:** A future `@thread-spool/astro` package can provide build-time conveniences (virtual config modules, CSS injection), but it cannot replace the runtime `ThreadSpoolProvider` props (`adapter`, `sessionKey`), which are inherently request-scoped.
- **SSR Policy Resolution:** Currently, `getViewerCommentPolicy` resolves client-side. On a dynamic SSR host, this causes a client round-trip. A future optimization could introduce an `initialViewerPolicy?` prop to allow server-rendered affordances, though this is not required for the v2 baseline.
