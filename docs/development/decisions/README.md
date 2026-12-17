# Architecture decision records

Decisions record what was decided and why; they do not record delivery status.
Architecture and reference describe current implementation.

See [CONTRIBUTING.md](../../../CONTRIBUTING.md#documentation-authority) for authority
and [schema.md](../../schema.md) for lifecycle/metadata rules.

| Record | Subject |
| --- | --- |
| [ADR-0001](0001-comment-model-v2.md) | Comment Model v2 |
| [ADR-0002](0002-comment-domain-and-content.md) | Comment domain and content representation |
| [ADR-0003](0003-viewer-policy-and-authority.md) | Session-scoped viewer policy and backend authority |
| [ADR-0004](0004-pagination-replies-and-mutations.md) | Numbered pagination, first-reply batching and mutation refresh |
| [ADR-0005](0005-host-integration-and-layering.md) | Host-owned integration and framework-specific client layers |
| [ADR-0006](0006-prefetch-and-initial-state.md) | Framework-neutral prefetch state with internal cache ownership |
| [ADR-0007](0007-styling-and-customization.md) | Static package styling and scoped customization |
| [ADR-0008](0008-package-delivery.md) | ESM-only delivery and explicit runtime dependencies |
| [ADR-0009](0009-consumer-and-archive-verification.md) | One built-package consumer and independent archive verification |
| [ADR-0010](0010-draft-persistence.md) | Optional discussion-scoped browser draft persistence |
| [ADR-0011](0011-internal-cache-and-browser-loading.md) | Internal cache ownership and browser content loading |
| [ADR-0012](0012-in-memory-comment-input.md) | In-memory unfinished comment input |
| [ADR-0013](0013-comment-collections-and-mutation-consistency.md) | Comment collections and mutation consistency |
| [ADR-0014](0014-host-integration-and-layering.md) | Host integration and layering |
| [ADR-0015](0015-workbench-and-verification-consumer.md) | Source Storybook workbench and independent public-package verification consumer |
| [ADR-0016](0016-css-thread-lines-and-presentation-surface.md) | CSS thread lines and the expanded presentation surface |
| [ADR-0017](0017-inline-form-ownership-and-instant-rendering.md) | Inline form ownership and instant rendering |
| [ADR-0018](0018-theme-tokens-and-default-colour-schemes.md) | Theme tokens and default colour schemes |
| [ADR-0019](0019-inline-forms-footer-actions-and-dismissal.md) | Inline forms, footer actions and dismissal |
| [ADR-0020](0020-theme-tokens-colour-schemes-and-author-avatars.md) | Theme tokens, default colour schemes and author avatars |
| [ADR-0021](0021-comment-domain-content-and-author-accounts.md) | Comment domain, content representation and author accounts |
| [ADR-0022](0022-viewer-policy-authority-and-account-matching.md) | Session-scoped viewer policy, backend authority and account matching |
| [ADR-0023](0023-theme-tokens-colour-schemes-and-avatar-shades.md) | Theme tokens, default colour schemes and avatar shades |
| [ADR-0024](0024-comment-collections-mutation-consistency-and-write-results.md) | Comment collections, mutation consistency and write results |
| [ADR-0025](0025-host-locked-discussions.md) | Host-locked discussions |
| [ADR-0026](0026-comment-write-results-and-new-comment-placement.md) | Comment collections, write results and new-comment placement |
| [ADR-0027](0027-session-user-and-backend-viewer-permissions.md) | Session user, backend viewer and viewer permissions |
| [ADR-0028](0028-one-discriminator-key-guest-name-and-tombstone-entity.md) | One discriminator key, a guest name on create and a tombstone entity |
| [ADR-0029](0029-best-effort-display-and-development-validation.md) | Best-effort display and adapter validation during development |
| [ADR-0030](0030-shared-mock-adapter-package.md) | Source workbench, shared private mock adapter and independent verification consumer |
