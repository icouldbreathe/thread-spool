# Thread Spool Documentation

This directory holds maintained architecture contracts and consequential decisions.

## Document Directory Roles

| Directory | Role | Lifecycle | Purpose |
|---|---|---|---|
| [`architecture/`](architecture/) | **How it works** | Living | Normative target architecture, layer boundaries, and host integration contracts. |
| [`decisions/`](decisions/README.md) | **Why it was built this way** | Immutable | Architecture Decision Records (ADRs). Immutable rationale and trade-offs. |

---

## Authority Order

Approved `decisions/` records govern architectural choices. The living
`architecture/` contracts define the corresponding boundaries and behavior.
Discussions, issues and PRs coordinate proposals and work; they do not
independently override approved contracts.

---

## Frontmatter Schema

Documentation records in `architecture/` and `decisions/` require YAML frontmatter following [`schema.md`](schema.md) and [`schema.json`](schema.json). Navigation-only `README.md` indexes are exempt.

See [`schema.md`](schema.md) for allowed fields, data types, and enum values.

## Architecture contracts

- [Comment model and behavior](architecture/comment-model.md): types, viewer policy, pagination and mutations.
- [Integration contract](architecture/integration-contract.md): adapter and provider interfaces.
- [Library architecture](architecture/target-library.md): layers, SSR, styling and package delivery.

## Work coordination

See [CONTRIBUTING.md](../CONTRIBUTING.md) for work coordination through discussions,
issues and PRs. This directory holds maintained architecture and decisions.
Contributors choose where to keep temporary execution notes; those notes need
not be committed or retained.
