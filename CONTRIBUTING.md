# Contributing to Thread Spool

Thank you for contributing to Thread Spool! This guide outlines the development workflow, coding standards, documentation hierarchy, and pull request expectations.

## Development Setup

For local prerequisites, dependency installation, and verified build, test, and lint commands, see [development guide](DEVELOPMENT.md).

Library source and unit tests live in `packages/thread-spool/`. The private
Storybook development app lives in `apps/workbench/`, and the private in-memory
adapter it shares with the docs site demo in `packages/mock-adapter/`; public integration
verification lives in `apps/consumer/`. Each project declares its own dependencies. The private `examples/supabase/` app owns
the concrete backend integration. Publish only from `packages/thread-spool/`.

## Contribution Workflow

1. **Find the work context.** Read the relevant issue or proposal and the controlling ADRs and architecture contracts. For straightforward changes, a focused issue or PR can supply enough context.
2. **Explore when needed.** Use Discussions for open questions, research, alternatives and design proposals. A discussion need not result in implementation. Record an agreed direction before treating it as a project commitment.
3. **Track intended work.** Use an issue for agreed scope, acceptance criteria, unresolved questions and progress. Summarize the agreed outcome and link the proposal for rationale. Update the issue body when agreed scope changes. For larger work, link implementation issues that can be delivered independently.
4. **Choose your working process.** Use the planning tools and temporary notes that help you work. The project does not prescribe their location, format, commit history or permanent retention. Routine session notes, generated execution plans and research dumps are not repository documentation by default.
5. **Deliver focused changes.** Link the relevant work, run the applicable checks from the development guide, and update maintained documentation when behavior or contracts change.
6. **Leave useful outcomes.** Record consequential decisions in ADRs, current structure and behavior in architecture/reference, verification in checks, and unfinished work in issues. Working notes may be discarded after useful outcomes are preserved; their history is optional.

For small, self-contained improvements, including typo fixes, a focused PR is enough; no preliminary issue or discussion is required. Use [Ideas](https://github.com/icouldbreathe/thread-spool/discussions/categories/ideas) for exploration and [General](https://github.com/icouldbreathe/thread-spool/discussions/categories/general) for design proposals. A discussion's presence or reactions alone do not signify approval. An issue's existence does not mean its proposal is approved.

## Discussion, issue and PR templates

Use the relevant checked-in template when opening a discussion, issue or PR:

| Template                                                      | When to use it                                                               |
| ------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| [Ideas discussion](.github/DISCUSSION_TEMPLATE/ideas.yml)     | Explore a problem, opportunity or open question.                             |
| [General discussion](.github/DISCUSSION_TEMPLATE/general.yml) | Propose a concrete direction and examine alternatives and tradeoffs.         |
| [Bug report](.github/ISSUE_TEMPLATE/bug_report.md)            | Report unexpected behavior with reproduction steps and environment details.  |
| [Feature request](.github/ISSUE_TEMPLATE/feature_request.md)  | Describe a capability, its use case and possible alternatives.               |
| [Task](.github/ISSUE_TEMPLATE/task.md)                        | Define concrete implementation or maintenance scope and acceptance criteria. |
| [Tracking issue](.github/ISSUE_TEMPLATE/tracking_issue.md)    | Coordinate a larger agreed change and its delivery tasks.                    |
| [Pull request](.github/PULL_REQUEST_TEMPLATE.md)              | Explain the change and its verification.                                     |

Prefix issue titles with `[Bug]`, `[Feature]`, `[Task]` or `[Tracking]` to match
the selected template. Use `[Tracking]` for a larger goal that coordinates several
tasks; use `[Task]` for a specific piece of implementation or maintenance work.
The issue templates prefill these prefixes in the web UI. Include the prefix
when creating through CLI or API as well.

Link relevant ADRs without repeating their status in the issue; the decision
record owns that information.

When creating through CLI or API, read the relevant template and apply its
structure explicitly. Verify the submitted content regardless of creation method.

## Coding Standards

- **Type Safety**: Preserve strict TypeScript safety. Avoid `any` and unchecked type assertions at package, adapter, or transport boundaries.
- **Formatting**: Prettier owns whitespace, line breaking and quoting for authored code, tests, styles and configuration (`.prettierrc.json`, `.prettierignore`). Format changed files before committing with `pnpm exec prettier --write <files>`; `pnpm format` formats the whole repository. Cached `pnpm format:check` runs first in `pnpm check`. Do not hand-align code or reformat unrelated files.
- **Clean Changes**: Never commit secrets, tokens, local environment files (`.env`), production data, or generated build directories.
- **Pre-release, no downstream consumers**: Thread Spool is being extracted from a single host application and has not been published to any registry. There are no external consumers of its public API. Breaking changes to exported types, hooks, and adapter contracts do not require compatibility shims or migration guides — clean breaks are preferred.
- **Approved APIs**: Do not introduce compatibility shims for unapproved public APIs. Make intentional breaking changes only when permitted by an approved decision or agreed work scope consistent with the contracts.

## Documentation Authority

Decisions record what was decided, the rationale and constraints. Architecture
and reference describe the current implementation; guides explain how to work
with it. Delivery is tracked in issues and PRs. An unimplemented decision is a
normal delivery gap and requires no special action: do not rewrite the decision
to match code or change behavior merely to close a documentation gap. A proposed
change that violates an approved decision's constraints requires a new or
superseding approved decision first.

When architecture or reference disagrees with current behavior, source wins and
the document is corrected. Source-backed descriptive corrections do not authorize
changing an approved decision's constraints. If core imports a React UI module
despite ADR-0005's dependency rule, that is a code defect to track, not permission
to rewrite the architecture to allow it. Preserve the boundary and identify any
observed exception as a defect. Decision-record changes remain separate from
implementation work; editorial corrections to approved records require maintainer
authorization.

[Architecture](docs/development/ARCHITECTURE.md) maps responsibilities;
[reference](docs/development/reference/) describes interfaces/behavior;
[guides](docs/development/guides/) explain procedures;
[decisions](docs/development/decisions/README.md) preserve choices and rationale.
[Schema lifecycle rules](docs/schema.md#lifecycle-rules) govern record maintenance.
CONTRIBUTING.md owns workflow; the [DEVELOPMENT.md](DEVELOPMENT.md)
owns setup and commands. Temporary working notes need not duplicate them.

## Pull Request Checklist

Before submitting a pull request, ensure your branch satisfies the following:

- [ ] Link the relevant issue or proposal when applicable, and identify affected ADRs and architecture contracts.
- [ ] List all verification commands executed and report their exact outcomes.
- [ ] Verify that new changes introduce no regressions or new lint errors.
- [ ] **Check relevant decisions:** an unimplemented decision needs no special action; **a change that violates an approved decision’s constraints requires a new or superseding approved decision first.**
- [ ] When changing implemented behavior, update affected architecture or reference in the same PR. When renaming/removing source files, update their documentation links, including Key source modules, in the same PR.
- [ ] Architecture/reference/guide/decision records in `docs/development/` follow [docs/schema.json](docs/schema.json) and have valid links; navigation-only READMEs are exempt.
- [ ] Confirm adherence to coding standards (no secrets, unchecked types, or unapproved API shims).
