# Contributing to Thread Spool

Thank you for contributing to Thread Spool! This guide outlines the development workflow, coding standards, documentation hierarchy, and pull request expectations.

## Development Setup

For local prerequisites, dependency installation, and verified build, test, and lint commands, see [DEVELOPMENT.md](DEVELOPMENT.md).

## Contribution Workflow

1. **Consult Authority Documents**: Review the controlling decision or architecture document under `docs/` before altering package boundaries, public APIs, or integration contracts.
2. **Active Plans**: If your contribution relates to a planned initiative, ensure changes align with the relevant roadmap in `docs/plans/`.
3. **Focused Changes**: Make the smallest coherent change necessary to accomplish the task.
4. **Verify Locally**: Run verification commands (`pnpm test`, `pnpm check`, `pnpm check:package`) as outlined in [DEVELOPMENT.md](DEVELOPMENT.md).
5. **Keep Docs in Sync**: Update documentation in the same pull request whenever public APIs, architecture boundaries, or behaviors change.

Library source and unit tests live in `packages/thread-spool/`; the private
development app and public integration tests live in `apps/consumer/`. Each
project declares its own dependencies. Publish only from `packages/thread-spool/`.

## Coding Standards

- **Type Safety**: Preserve strict TypeScript safety. Avoid `any` and unchecked type assertions at package, adapter, or transport boundaries.
- **Clean Changes**: Never commit secrets, tokens, local environment files (`.env`), production data, or generated build directories.
- **Pre-release, no downstream consumers**: Thread Spool is being extracted from a single host application and has not been published to any registry. There are no external consumers of its public API. Breaking changes to exported types, hooks, and adapter contracts do not require compatibility shims or migration guides — clean breaks are preferred.
- **Approved APIs**: Do not introduce compatibility shims for unapproved public APIs. Make intentional breaking changes only when permitted by an approved decision or plan.

## Documentation Authority

When documentation files conflict, authority is prioritized in this order:

1. `docs/decisions/` (Approved architecture decision records override all others)
2. `docs/architecture/` (Normative living contracts and boundaries)
3. `docs/plans/` (Execution roadmaps and phase briefs)
4. `docs/research/` (Historical observations and evidence; non-authoritative)

## Pull Request Checklist

Before submitting a pull request, ensure your branch satisfies the following:

- [ ] State the relevant decision, architecture contract, or roadmap item governing the change.
- [ ] List all verification commands executed and report their exact outcomes.
- [ ] Verify that new changes introduce no regressions or new lint errors.
- [ ] Include documentation updates for any externally visible or architectural changes.
- [ ] Ensure any newly added docs under `docs/` follow the frontmatter schema in [`docs/schema.md`](docs/schema.md) and contain valid relative links.
- [ ] Confirm adherence to coding standards (no secrets, unchecked types, or unapproved API shims).
