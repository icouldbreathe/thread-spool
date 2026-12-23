# Architecture decision records

Decisions record what was decided and why, not whether it is implemented.

Only current records are kept here, so the numbering has gaps. A superseded record
stays in git history, and links to it are pinned to a commit that contains it.

For what a decision controls, see
[documentation authority](../../../CONTRIBUTING.md#documentation-authority). To add or
replace a record, see the [lifecycle rules](../../schema.md#lifecycle-rules).

| Record | Subject |
| --- | --- |
| [ADR-0011](0011-internal-cache-and-browser-loading.md) | Internal cache ownership and browser content loading |
| [ADR-0012](0012-in-memory-comment-input.md) | In-memory unfinished comment input |
| [ADR-0014](0014-host-integration-and-layering.md) | Host integration and layering |
| [ADR-0019](0019-inline-forms-footer-actions-and-dismissal.md) | Inline forms, footer actions and dismissal |
| [ADR-0023](0023-theme-tokens-colour-schemes-and-avatar-shades.md) | Theme tokens, default colour schemes and avatar shades |
| [ADR-0025](0025-host-locked-discussions.md) | Host-locked discussions |
| [ADR-0026](0026-comment-write-results-and-new-comment-placement.md) | Comment collections, write results and new-comment placement |
| [ADR-0027](0027-session-user-and-backend-viewer-permissions.md) | Session user, backend viewer and viewer permissions |
| [ADR-0028](0028-one-discriminator-key-guest-name-and-tombstone-entity.md) | One discriminator key, a guest name on create and a tombstone entity |
| [ADR-0029](0029-best-effort-display-and-development-validation.md) | Best-effort display and adapter validation during development |
| [ADR-0031](0031-native-browser-controls.md) | Native browser controls for menus and popovers |
| [ADR-0032](0032-documentation-locations.md) | User documentation on the docs site, contributor documentation in the repository |
| [ADR-0033](0033-mock-adapter-in-library-behavior-tests.md) | Private projects around the library, and the mock adapter in its behavior tests |
| [ADR-0034](0034-package-delivery-and-browser-minimums.md) | ESM-only delivery, runtime dependencies and browser minimums |
