# Contribute to Thread Spool

For setup, commands and checks, see the [development guide](DEVELOPMENT.md).

## Workflow

For a small, self-contained change, open a pull request. You do not need an issue or a
discussion.

For a larger change, follow these steps:

1. Read the issue or proposal, and the [decisions](docs/development/decisions/README.md)
   for that area.
2. If the direction is still open, start a discussion. Use
   [Ideas](https://github.com/icouldbreathe/thread-spool/discussions/categories/ideas)
   to explore a problem, and
   [General](https://github.com/icouldbreathe/thread-spool/discussions/categories/general)
   to propose a design.
3. Track agreed work in an issue, with its scope, acceptance criteria and unresolved
   questions. If the agreed scope changes, update the issue body. Split large work into
   issues that can be delivered independently.
4. Deliver a focused pull request.
5. Put decisions in ADRs, current behavior in architecture and reference, verification
   in checks, and unfinished work in issues.

An open issue, a discussion or its reactions do not mean that a proposal is approved.

Plans, session notes and research are not repository documentation by default.

## Templates

Use the [issue, discussion and pull request templates](.github/). For one piece of work,
open a task. To coordinate several tasks, open a tracking issue.

If you use the CLI or API, apply the template yourself and check the submitted content.
Start an issue title with `[Bug]`, `[Feature]`, `[Task]` or `[Tracking]`. Link related
ADRs without their status, because the decision record owns it.

## Coding standards

- Avoid `any` and unchecked type assertions where data crosses a package, adapter or
  transport boundary.
- Before you commit, run `pnpm exec prettier --write <files>`. Do not reformat unrelated
  files.
- Keep secrets in `.env` or `.env.local`. Git ignores both.
- Before 1.0, prefer a clean break to a compatibility shim. Put breaking changes
  in a minor version and list them in the [changelog](packages/thread-spool/CHANGELOG.md).
  They still need an approved decision, or agreed work that allows them.

## Documentation authority

[Decisions](docs/development/decisions/README.md) record what was decided, why, and the
constraints that follow. [Architecture](docs/development/ARCHITECTURE.md),
[reference](docs/development/reference/) and [guides](docs/development/guides/) describe
the current implementation. Issues and pull requests track delivery.

Documentation for people who use the library lives in
[apps/site/](apps/site/src/content/docs/) and is published at
[threadspool.davidcio.me](https://threadspool.davidcio.me/). Documentation for
contributors stays in `docs/`.

If a document, a decision and the source disagree, apply these rules:

- **Architecture or reference does not match the source.** Correct the document.
- **A decision is not implemented yet.** This is a normal delivery gap. Do not rewrite
  the decision to match the code, and do not change behavior only to close the gap.
- **The source violates a decision's constraint.** This is a defect. Track it in an
  issue, and do not change the documents to allow it. For example,
  [ADR-0014](docs/development/decisions/0014-host-integration-and-layering.md) does not
  let core import React.
- **Your change would violate an approved decision's constraint.** First, get a new or
  superseding decision approved.

Keep edits to decision records separate from implementation work. Even an editorial
correction to an approved record needs the maintainer's authorization.

The [documentation schema](docs/schema.md) defines the format and lifecycle of these
records.

## Pull request checklist

- [ ] Link the issue or proposal, and name the ADRs that the change affects.
- [ ] If the change violates a decision's constraint, link the approved decision that
  allows it.
- [ ] List the checks that you ran, with their results.
- [ ] If behavior changed, update architecture or reference.
- [ ] If you moved or removed source files, update the links to them, including the "Key
  source modules" tables.
- [ ] If you changed a record in `docs/development/`, check its frontmatter against the
  [schema](docs/schema.md).
