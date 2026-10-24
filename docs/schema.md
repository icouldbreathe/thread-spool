# Documentation Frontmatter Schema

Documentation records in `docs/architecture/` and `docs/decisions/` must begin with a YAML frontmatter block enclosed by `---`. Navigation-only `README.md` indexes are exempt: they link to records and specifications rather than establish decisions or contracts, and are excluded from frontmatter validation.

The authoritative, machine-readable schema definition is defined in [**`docs/schema.json`**](schema.json) adhering to the [JSON Schema Draft 2020-12](https://json-schema.org/draft/2020-12/schema) standard. This document provides the human and agent reference for field definitions, directory mappings, lifecycle semantics, and editor integrations.

---

GitHub templates and contributor working notes do not use this schema.

## 1. Document Types and Schemas

All documents require a base set of fields:
- `title` (`string`): Human-readable document title.
- `type` (`string`): Discriminator matching one of the two document classifications.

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

---

## 2. Directory Schema Mapping

| Directory | Schema Type | Example Path | Status Values |
|---|---|---|---|
| `docs/architecture/` | `architecture` | `docs/architecture/target-library.md` | `target`, `current`, `superseded` |
| `docs/decisions/` | `decision` | `docs/decisions/0001-comment-model-v2.md` | `proposed`, `approved`, `superseded`, `rejected` |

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

3. **Document currency and historical records**:
   - Living architecture, this schema pair and root documentation describe the
     current repository. Commands, paths and verification surfaces must match
     the tree.
   - Repair current normative links to point at maintained contracts. When an
     ADR needs original provenance, use a commit-pinned historical link;
     obsolete execution records need not remain in the working tree.

---

## 4. Contract Specification & Verification

The authoritative, machine-readable schema definition is defined in [`schema.json`](schema.json) adhering to the [JSON Schema Draft 2020-12](https://json-schema.org/draft/2020-12/schema) standard.

### 4.1 Schema Definition (`schema.json`)

The schema defines individual sub-schemas for each document category via JSON Pointers:
- Architecture specifications: `#/$defs/ArchitectureFrontmatter`
- Architectural decisions (ADRs): `#/$defs/DecisionFrontmatter`

Every sub-schema sets `additionalProperties: false`: field sets are closed and
unknown fields are rejected.

Any automated or agentic modification of documentation must adhere to these definitions.

Frontmatter conformance is currently checked in review. CI checks Markdown links,
not frontmatter against JSON Schema. Automated schema enforcement would require
extracting frontmatter before validation; add it only when the benefit justifies
its tooling and maintenance.

### 4.2 CI Link Verification (`lychee`)

To prevent documentation rot and ensure valid cross-referencing, [**`lychee`**](https://github.com/lycheeverse/lychee) runs in CI (`.github/workflows/docs-lint.yml`) on every pull request to verify that all relative and external Markdown links resolve without broken links.
