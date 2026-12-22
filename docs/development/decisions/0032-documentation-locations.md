---
title: User documentation on the docs site, contributor documentation in the repository
type: decision
id: ADR-0032
status: approved
date: "2026-12-22"
---

# Decision 0032: User documentation on the docs site, contributor documentation in the repository

## Status and scope

Approved on 2026-12-22. Covers where documentation lives, not how it is written or how
the site is built and deployed.

## Context

Thread Spool has two groups of readers. People who use the library want to install,
connect and style it, and need no knowledge of this repository. Contributors and coding
agents need the architecture, the decisions and the reasons behind the code, next to the
source that they describe.

User guides used to be Markdown files in `docs/user/`, beside the contributor
documentation. The docs site now needs the same guides as pages, with navigation, search
and a live demo. Keeping both would mean two copies that can drift apart.

## Decision

Each document has one home, chosen by its reader:

| Reader | Home | Read at |
| --- | --- | --- |
| Someone who uses the library | `apps/site/src/content/docs/` | [threadspool.davidcio.me](https://threadspool.davidcio.me/) |
| Contributors and coding agents | `docs/`, and the guides in the repository root | GitHub, or a checkout |

- A fact that both groups need is explained in one place, and the other links to it.
  What a host can rely on, such as options, CSS properties and the adapter contract,
  belongs on the site. How the library does it belongs in `docs/development/`.
- Links for people who use the library, such as the package's `homepage` and its README,
  go to the site.
- Links between contributor documents and user pages go to the files in `apps/site/`,
  because contributors edit those files.
- The site does not publish contributor documentation. Its Contributing page links to it
  on GitHub.

READMEs stay beside the code that they introduce. The library's README is a short
introduction that links to the site for the rest.

## Alternatives and consequences

- **Everything in `docs/`, with the site reading from there,** would keep one folder. The
  site's build would depend on files outside its app, and pages that use its components
  would sit among plain Markdown records.
- **Everything on the site** would give one place to search. People who only want to use
  the library would have to look past decision records and internals, which also change
  with the source rather than with releases.
- **A separate repository for the site** would separate the two completely. A change to
  the library and its user documentation could no longer land in one pull request, and the
  demo could not use the library from the same commit.

A change to public behaviour can now need edits in two places: the site for hosts, and
`docs/development/` for contributors. User pages also read worse on GitHub, because
their links are site paths, which do not work there.

## Evidence and related decisions

- [Issue 88](https://github.com/icouldbreathe/thread-spool/issues/88): the docs site and
  the move of the user guides
- [Documentation authority](../../../CONTRIBUTING.md#documentation-authority): which
  document wins when two disagree
- [Documentation schema](../../schema.md): the format of the records in
  `docs/development/`
- [ADR-0030](https://github.com/icouldbreathe/thread-spool/blob/64ea12c25b256ee2dd3974eacb8c4e520d850f73/docs/development/decisions/0030-shared-mock-adapter-package.md): the mock adapter that the site's demo
  uses
