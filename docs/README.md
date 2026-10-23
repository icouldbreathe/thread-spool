# Thread Spool Documentation

This directory contains the authoritative technical documentation, architecture specifications, decision records, execution plans, and historical research for the Thread Spool project.

## Document Directory Roles

| Directory | Role | Lifecycle | Purpose |
|---|---|---|---|
| [`architecture/`](architecture/) | **How it works** | Living | Normative target architecture, layer boundaries, and host integration contracts. |
| [`decisions/`](decisions/) | **Why it was built this way** | Immutable | Architecture Decision Records (ADRs). Immutable rationale and trade-offs. |
| [`plans/`](plans/) | **How & when it gets built** | Active / Transient | Execution roadmaps and phase briefs for active initiatives. |
| [`research/`](research/) | **What evidence informed it** | Frozen snapshots | Chronological, point-in-time discoveries, audits, and spikes organized by year (`YYYY/YYYY-MM-DD-<slug>.md`). |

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

All markdown files located in `architecture/`, `decisions/`, `plans/`, and `research/` must begin with YAML frontmatter following the schema documented in [`schema.md`](schema.md) and authoritatively defined in [`schema.json`](schema.json).

See [`schema.md`](schema.md) for allowed fields, data types, and enum values.

## Initiative status

- [Package extraction](plans/package-extraction/plan.md): Phases 1–6 complete;
  Phase 7, example and release hardening, is next within that initiative.
- [UI area organization](plans/ui-area-organization/plan.md): Complete.
- [tsdown migration](plans/tsdown-migration/plan.md): Complete.
  The tsdown ESM/CSS/declaration build, independent packed-consumer harness,
  browser checks and manual reduced-motion acceptance passed.

- [Workspace and consumer consolidation](plans/workspace-consumer/plan.md):
  Complete. One published library, one private built-package development/test
  consumer, standard validators and CI archive installation checks.
