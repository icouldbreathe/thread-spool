# Contributing to Thread Spool

Thank you for contributing to Thread Spool! This guide outlines the development workflow, coding standards, documentation hierarchy, and pull request expectations.

## Development Setup

For local prerequisites, dependency installation, and verified build, test, and lint commands, see [DEVELOPMENT.md](DEVELOPMENT.md).

## Contribution Workflow

1. **Find the work context.** Read the relevant issue or proposal and the controlling ADRs and architecture contracts. For straightforward changes, a focused issue or PR can supply enough context.
2. **Explore when needed.** Use Discussions for open questions, research, alternatives and design proposals. A discussion need not result in implementation. Record an agreed direction before treating it as a project commitment.
3. **Track intended work.** Use an issue for agreed scope, acceptance criteria, unresolved questions and progress. Summarize the agreed outcome and link the proposal for rationale. Update the issue body when agreed scope changes. For larger work, link implementation issues that can be delivered independently.
4. **Choose your working process.** Use the planning tools and temporary notes that help you work. The project does not prescribe their location, format, commit history or permanent retention. Routine session notes, generated execution plans and research dumps are not repository documentation by default.
5. **Deliver focused changes.** Link the relevant work, run the applicable checks from DEVELOPMENT.md, and update maintained documentation when behavior or contracts change.
6. **Leave useful outcomes.** Record consequential decisions in ADRs, resulting contracts in architecture docs, verification in checks, and unfinished work in issues. Working notes may be discarded after useful outcomes are preserved; their history is optional.

For small, self-contained improvements, including typo fixes, a focused PR is enough; no preliminary issue or discussion is required. Use [Ideas](https://github.com/icouldbreathe/thread-spool/discussions/categories/ideas) for exploration and [General](https://github.com/icouldbreathe/thread-spool/discussions/categories/general) for design proposals. A discussion's presence or reactions alone do not signify approval. An issue's existence does not mean its proposal is approved.

## Working with shared context

Keep an open issue's scope and acceptance criteria readable without reconstructing a discussion. Link a discussion when it contains relevant rationale or unresolved questions; the issue body supplies the work scope. Read the issue first, then referenced discussion material when needed. Record governing ADRs and use reachable references to the documents.

Use the relevant checked-in issue or PR template when composing through the UI, CLI or API, and verify the resulting content. When agreed work scope changes, update the open issue and notify the active contributor through the supported session or PR channel; an issue comment alone may not reach a running agent.

A closing comment states what was delivered against the criteria, including anything dropped or changed. Closed issue bodies are dated snapshots and are not edited to track later ADR changes. Approved ADRs remain authoritative for subsequent work; no issue-synchronization process is introduced.

A supplied brief is a task artifact written by the human or delegating agent from the issue. It contains scope, acceptance criteria, applicable ADRs/contracts with their recorded status, and known gaps or unresolved questions. Identify the source issue and when it was read. The brief can be supplied in a task prompt, attachment or other accessible artifact; no repository path or extra schema is required. Supply it before a run when remote issue access is unavailable. Continue independent work and report any missing decision that prevents the remaining task.

The same shared artifacts, architectural authority, verification and acceptance rules apply to human contributors, interactive agent-assisted work and unattended agents. Contributors choose execution tools, temporary notes and their storage. The human running an agent delegates its scope and permitted actions; unattended execution does not itself authorize architectural approval, merging or publication.

Library source and unit tests live in `packages/thread-spool/`; the private
development app and public integration tests live in `apps/consumer/`. Each
project declares its own dependencies. Publish only from `packages/thread-spool/`.

## Coding Standards

- **Type Safety**: Preserve strict TypeScript safety. Avoid `any` and unchecked type assertions at package, adapter, or transport boundaries.
- **Clean Changes**: Never commit secrets, tokens, local environment files (`.env`), production data, or generated build directories.
- **Pre-release, no downstream consumers**: Thread Spool is being extracted from a single host application and has not been published to any registry. There are no external consumers of its public API. Breaking changes to exported types, hooks, and adapter contracts do not require compatibility shims or migration guides — clean breaks are preferred.
- **Approved APIs**: Do not introduce compatibility shims for unapproved public APIs. Make intentional breaking changes only when permitted by an approved decision or agreed work scope consistent with the contracts.

## Documentation Authority

Approved ADRs govern architectural decisions. Architecture documents describe maintained contracts and boundaries consistent with those decisions. Issues, discussions and PRs coordinate proposals and work; they do not independently override approved contracts.

A proposed architectural change must identify affected ADRs or contracts and obtain maintainer agreement before implementation. A contradiction between an approved ADR and shipped behavior is a red alert: stop and escalate to the maintainer. Never resolve it on your own initiative; corrections to approved decision records are made or authorized by the maintainer only.

CONTRIBUTING.md owns contribution workflow. DEVELOPMENT.md owns setup and verified commands. Do not duplicate those instructions in temporary working context.

## Pull Request Checklist

Before submitting a pull request, ensure your branch satisfies the following:

- [ ] Link the relevant issue or proposal when applicable, and identify affected ADRs and architecture contracts.
- [ ] List all verification commands executed and report their exact outcomes.
- [ ] Verify that new changes introduce no regressions or new lint errors.
- [ ] Include documentation updates for any externally visible or architectural changes.
- [ ] Ensure records in `docs/architecture/` and `docs/decisions/` follow the frontmatter schema in [`docs/schema.md`](docs/schema.md) and contain valid relative links.
- [ ] Confirm adherence to coding standards (no secrets, unchecked types, or unapproved API shims).
