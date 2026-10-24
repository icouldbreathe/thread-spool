# Thread Spool Documentation

This directory holds current project contracts, consequential decisions and the context needed to continue active work.

## Document Directory Roles

| Directory | Role | Lifecycle | Purpose |
|---|---|---|---|
| [`architecture/`](architecture/) | **How it works** | Living | Normative target architecture, layer boundaries, and host integration contracts. |
| [`decisions/`](decisions/README.md) | **Why it was built this way** | Immutable | Architecture Decision Records (ADRs). Immutable rationale and trade-offs. |
| [`plans/`](plans/README.md) | **What remains to be built** | Transient | Intent, progress and acceptance criteria for active work. |

---

## Authority Order

When documentation files conflict, authority is strictly prioritized in this order:

1. **`decisions/`** (Approved decisions override other documents)
2. **`architecture/`** (Living normative contracts and boundaries)
3. **`plans/`** (Sequencing, phase scopes, and completion gates)
4. **`research/`** (Historical observations and exploratory data; never authoritative)

Research documents never override approved architecture contracts or decisions. Phase briefs implement the higher-authority documents; they do not redefine them.

---

## Frontmatter Schema

Documentation records in `architecture/`, `decisions/`, `plans/`, and `research/` require YAML frontmatter following [`schema.md`](schema.md) and [`schema.json`](schema.json). Navigation-only `README.md` indexes are exempt.

See [`schema.md`](schema.md) for allowed fields, data types, and enum values.

## Architecture contracts

- [Comment model and behavior](architecture/comment-model.md): types, viewer policy, pagination and mutations.
- [Integration contract](architecture/integration-contract.md): adapter and provider interfaces.
- [Library architecture](architecture/target-library.md): layers, SSR, styling and package delivery.

## Keeping context current

Humans and agents share the same contracts and decisions. Plans support active
work; investigations support live questions. On completion, consolidate useful
knowledge, transfer unfinished tasks and remove the working records. Retain
separate research only for unique evidence worth keeping available. Git history
holds retired execution detail; the working tree is not a historical archive.
