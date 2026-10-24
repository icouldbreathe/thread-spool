# Documentation Frontmatter Schema

Documentation records in `docs/architecture/`, `docs/decisions/`, `docs/plans/`, and `docs/research/` must begin with a YAML frontmatter block enclosed by `---`. Navigation-only `README.md` indexes are exempt: they link to records and specifications rather than establish decisions or contracts, and are excluded from frontmatter validation.

The authoritative, machine-readable schema definition is defined in [**`docs/schema.json`**](schema.json) adhering to the [JSON Schema Draft 2020-12](https://json-schema.org/draft/2020-12/schema) standard. This document provides the human and agent reference for field definitions, directory mappings, lifecycle semantics, and editor integrations.

---

## 1. Document Types and Schemas

All documents require a base set of fields:
- `title` (`string`): Human-readable document title.
- `type` (`string`): Discriminator matching one of the five document classifications.

All documentation dates (`date`, `updated`) are `YYYY-MM-DD` strings and SHOULD be
quoted in YAML (`date: "2026-10-23"`): YAML 1.1 parsers (js-yaml, PyYAML) resolve
unquoted scalars to timestamp objects, which fails `type: string` validation.
Validators MUST parse frontmatter with a string-preserving YAML schema (YAML 1.2
core semantics) or coerce timestamp values to `YYYY-MM-DD` strings before
applying the pattern; legacy documents contain unquoted dates and must remain
valid.

### 1.1 Architecture (`type: architecture`)
Living specifications governing package boundaries, API layers, and system interfaces. Located in `docs/architecture/`.

| Field | Type | Required | Description |
|---|---|---|---|
| `title` | `string` | Yes | Specification title |
| `type` | `"architecture"` | Yes | Fixed discriminator |
| `status` | `"target"` \| `"current"` \| `"superseded"` | Yes | Architectural status |
| `updated` | `string` (`YYYY-MM-DD`) | Yes | ISO date of last modification |

### 1.2 Decision (`type: decision`)
Architectural Decision Records (ADRs). Immutable once approved. Located in `docs/decisions/`.

| Field | Type | Required | Description |
|---|---|---|---|
| `title` | `string` | Yes | Decision title |
| `type` | `"decision"` | Yes | Fixed discriminator |
| `id` | `string` (regex: `^ADR-[0-9]{4}$`) | Yes | Canonical ADR identifier (e.g. `ADR-0001`) |
| `status` | `"proposed"` \| `"approved"` \| `"superseded"` \| `"rejected"` | Yes | Decision lifecycle state |
| `date` | `string` (`YYYY-MM-DD`) | Yes | ISO date of record |
| `supersedes` | `string[]` \| `null` | No | Identifiers of earlier ADRs whose decisions this record replaces |
| `superseded_by` | `string[]` \| `null` | No | Identifiers of approved successors that together replace this record |

Relationship lists must be non-empty, contain unique `ADR-XXXX` identifiers,
and use a list even for one identifier. Use `null` or omit the field when there
is no relationship. A successor names the earlier record in `supersedes`;
the earlier record names all its approved replacements in `superseded_by`.
Each successor states which decisions it replaces. Several successors may
collectively replace a broad ADR without designating a primary successor.

### 1.3 Plan (`type: plan`)
High-level execution plans governing multi-phase initiatives. Located in `docs/plans/<initiative>/plan.md`.

| Field | Type | Required | Description |
|---|---|---|---|
| `title` | `string` | Yes | Initiative title |
| `type` | `"plan"` | Yes | Fixed discriminator |
| `initiative` | `string` (kebab-case) | Yes | Initiative identifier slug |
| `status` | `"draft"` \| `"in-progress"` \| `"completed"` \| `"cancelled"` | Yes | Plan execution state |
| `active_phase` | `integer` \| `null` | Yes | 1-based index of active phase, or `null` |
| `total_phases` | `integer` (>= 1) | Yes | Total count of planned phases |
| `issue` | `string` \| `integer` \| `null` | No | Associated tracking issue, if any |

### 1.4 Phase Brief (`type: phase-brief`)
Execution briefs governing individual phases within an initiative. Located in `docs/plans/<initiative>/phase-<N>-<topic>.md`, or as a consolidated `execution.md` record covering the initiative.

| Field | Type | Required | Description |
|---|---|---|---|
| `title` | `string` | Yes | Phase brief title |
| `type` | `"phase-brief"` | Yes | Fixed discriminator |
| `initiative` | `string` (kebab-case) | Yes | Initiative identifier slug matching parent plan |
| `phase` | `integer` (>= 1) | Yes | 1-based index of this phase |
| `status` | `"draft"` \| `"planned"` \| `"in-progress"` \| `"completed"` | Yes | Phase execution state |
| `depends_on` | `string[]` | No | Array of prerequisite phase slugs or references |

### 1.5 Research (`type: research`)
Chronological research notes, benchmarks, and baseline audits. Located in `docs/research/<YYYY>/`.

| Field | Type | Required | Description |
|---|---|---|---|
| `title` | `string` | Yes | Research note title |
| `type` | `"research"` | Yes | Fixed discriminator |
| `date` | `string` (`YYYY-MM-DD`) | Yes | ISO date of research snapshot |
| `status` | `"frozen"` \| `"active"` | Yes | `frozen` indicates a dated snapshot while retained |
| `context` | `string` | Yes | Rationale or context for the investigation |

---

## 2. Directory Schema Mapping

| Directory | Schema Type | Example Path | Status Values |
|---|---|---|---|
| `docs/architecture/` | `architecture` | `docs/architecture/target-library.md` | `target`, `current`, `superseded` |
| `docs/decisions/` | `decision` | `docs/decisions/0001-comment-model-v2.md` | `proposed`, `approved`, `superseded`, `rejected` |
| `docs/plans/<initiative>/` | `plan` | `docs/plans/package-extraction/plan.md` | `draft`, `in-progress`, `completed`, `cancelled` |
| `docs/plans/<initiative>/` | `phase-brief` | `docs/plans/<initiative>/phase-N-topic.md` | `draft`, `planned`, `in-progress`, `completed` |
| `docs/research/<YYYY>/` | `research` | `docs/research/YYYY/YYYY-MM-DD-investigation.md` | `frozen`, `active` |

---

## 3. Lifecycle Rules

1. **Architecture (`type: architecture`)**:
   - `status: target`: Normative goal during an active multi-phase migration.
   - `status: current`: Current, living architecture of the codebase.
   - Must update `updated` date whenever boundaries, interfaces, or types are modified.

2. **Decisions (`type: decision`)**:
   - Preserve approved rationale as an immutable historical record. Lifecycle
     metadata and succession notices may be updated; other editorial or
     structural corrections require maintainer authorization.
   - When new decisions replace an old record, link them in both directions
     using `supersedes` and `superseded_by` lists. Mark the old record
     `superseded` once approved successors cover its full decision scope.
     Keep its path and section anchors available for historical references.

3. **Plans (`type: plan` and `type: phase-brief`)**:
   - Active execution trackers tied to an initiative or branch.
   - Updated as phases progress. Once all phases complete, `plan.status` transitions to `completed`.
   - Completion includes consolidating lasting contracts and explanations into
     architecture, consequential choices into ADRs, reproducible checks into
     tests, and outstanding work into an active plan or issue.
   - Retire completed plans and phase briefs once that consolidation is done
     and inbound links are repaired. No permanent completion report or archive
     directory is required; committed history preserves the execution trail.
   - A completed record retained for unique evidence remains a dated snapshot;
     do not rewrite it to pretend it describes later behavior.

4. **Research (`type: research`)**:
   - Organized strictly by year: `docs/research/YYYY/YYYY-MM-DD-<slug>.md`.
   - `status: active`: Working investigation scoped to a live question.
   - `status: frozen`: A dated evidence snapshot, unchanged while retained;
     freezing does not require permanent retention in the working tree.
   - Promote useful conclusions into their authoritative home. Retain separate
     research only for unique, reusable evidence or costly-to-repeat experiments;
     otherwise retire it after updating references. Discard raw session output
     and superseded exploration when their purpose ends.

5. **Document currency and historical records**:
   - Living documents — architecture, this schema pair, root documentation, and
     plans with a status other than `completed` — must state only what is true
     of the current repository: commands, paths, gates, and surfaces described
     as current must match the tree.
   - Retained completed plans, phase briefs, and `frozen` research are historical
     evidence: exempt from code-evolution updates, with present tense read as
     past. Their status describes the snapshot, not a permanent retention rule.
   - Repair current normative links to point at consolidated contracts. When
     an ADR needs original provenance, use a commit-pinned historical link;
     do not keep obsolete execution records solely to satisfy inbound links.

---

## 4. Contract Specification & Verification

The authoritative, machine-readable schema definition is defined in [`schema.json`](schema.json) adhering to the [JSON Schema Draft 2020-12](https://json-schema.org/draft/2020-12/schema) standard.

### 4.1 Schema Definition (`schema.json`)

The schema defines individual sub-schemas for each document category via JSON Pointers:
- Architecture specifications: `#/$defs/ArchitectureFrontmatter`
- Architectural decisions (ADRs): `#/$defs/DecisionFrontmatter`
- Initiatives and plans: `#/$defs/PlanFrontmatter`
- Phase execution briefs: `#/$defs/PhaseBriefFrontmatter`
- Chronological research: `#/$defs/ResearchFrontmatter`

Every sub-schema sets `additionalProperties: false`: field sets are closed and
unknown fields are rejected.

Any automated or agentic modification of documentation must adhere to these definitions.

Frontmatter conformance is currently checked in review. CI checks Markdown links,
not frontmatter against JSON Schema. Automated schema enforcement would require
extracting frontmatter before validation; add it only when the benefit justifies
its tooling and maintenance.

### 4.2 CI Link Verification (`lychee`)

To prevent documentation rot and ensure valid cross-referencing, [**`lychee`**](https://github.com/lycheeverse/lychee) runs in CI (`.github/workflows/docs-lint.yml`) on every pull request to verify that all relative and external Markdown links resolve without broken links.
