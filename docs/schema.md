# Documentation Frontmatter Schema

All documentation files in `docs/` (except `README.md` and schema files) must begin with a YAML frontmatter block enclosed by `---`.

The authoritative, machine-readable schema definition is defined in [**`docs/schema.json`**](schema.json) adhering to the [JSON Schema Draft 2020-12](https://json-schema.org/draft/2020-12/schema) standard. This document provides the human and agent reference for field definitions, directory mappings, lifecycle semantics, and editor integrations.

---

## 1. Document Types and Schemas

All documents require a base set of fields:
- `title` (`string`): Human-readable document title.
- `type` (`string`): Discriminator matching one of the five document classifications.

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
| `supersedes` | `string` \| `null` | No | Identifier of superseded ADR, if any |
| `superseded_by` | `string` \| `null` | No | Identifier of superseding ADR, if any |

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
Execution briefs governing individual phases within an initiative. Located in `docs/plans/<initiative>/phase-<N>-<topic>.md`.

| Field | Type | Required | Description |
|---|---|---|---|
| `title` | `string` | Yes | Phase brief title |
| `type` | `"phase-brief"` | Yes | Fixed discriminator |
| `initiative` | `string` (kebab-case) | Yes | Initiative identifier slug matching parent plan |
| `phase` | `integer` (>= 1) | Yes | 1-based index of this phase |
| `status` | `"draft"` \| `"planned"` \| `"in-progress"` \| `"completed"` | Yes | Phase execution state |
| `depends_on` | `string[]` | No | Array of prerequisite phase slugs |

### 1.5 Research (`type: research`)
Chronological research notes, benchmarks, and baseline audits. Located in `docs/research/<YYYY>/`.

| Field | Type | Required | Description |
|---|---|---|---|
| `title` | `string` | Yes | Research note title |
| `type` | `"research"` | Yes | Fixed discriminator |
| `date` | `string` (`YYYY-MM-DD`) | Yes | ISO date of research snapshot |
| `status` | `"frozen"` \| `"active"` | Yes | `frozen` indicates an immutable historical baseline |
| `context` | `string` | Yes | Rationale or context for the investigation |

---

## 2. Directory Schema Mapping

| Directory | Schema Type | Example Path | Status Values |
|---|---|---|---|
| `docs/architecture/` | `architecture` | `docs/architecture/target-library.md` | `target`, `current`, `superseded` |
| `docs/decisions/` | `decision` | `docs/decisions/0001-comment-model-v2.md` | `proposed`, `approved`, `superseded`, `rejected` |
| `docs/plans/<initiative>/` | `plan` | `docs/plans/package-extraction/plan.md` | `draft`, `in-progress`, `completed`, `cancelled` |
| `docs/plans/<initiative>/` | `phase-brief` | `docs/plans/package-extraction/phase-04-v2-model.md` | `draft`, `planned`, `in-progress`, `completed` |
| `docs/research/<YYYY>/` | `research` | `docs/research/2026/2026-09-23-codebase-baseline.md` | `frozen`, `active` |

---

## 3. Lifecycle Rules

1. **Architecture (`type: architecture`)**:
   - `status: target`: Normative goal during an active multi-phase migration.
   - `status: current`: Current, living architecture of the codebase.
   - Must update `updated` date whenever boundaries, interfaces, or types are modified.

2. **Decisions (`type: decision`)**:
   - Immutable historical records. Once `approved`, they are never rewritten.
   - If a new decision changes an old one, write a new ADR and update `superseded_by` on the old ADR.

3. **Plans (`type: plan` and `type: phase-brief`)**:
   - Active execution trackers tied to an initiative or branch.
   - Updated as phases progress. Once all phases complete, `plan.status` transitions to `completed`.

4. **Research (`type: research`)**:
   - Organized strictly by year: `docs/research/YYYY/YYYY-MM-DD-<slug>.md`.
   - `status: frozen`: Historical discovery data that is never updated.

---

## 4. Editor & Tooling Integration

Because [`schema.json`](schema.json) is standard JSON Schema Draft 2020-12, editors supporting the YAML Language Server (e.g. VS Code, JetBrains, Neovim) can provide automatic autocomplete, validation, and hover documentation inside Markdown frontmatter.

### 4.1 VS Code & LSP Configuration (`.vscode/settings.json`)

To provide context-aware autocomplete and validate directory placement, individual folders map directly to their corresponding sub-schema definitions via JSON Pointers:

```json
{
  "yaml.schemas": {
    "./docs/schema.json#/$defs/ArchitectureFrontmatter": "docs/architecture/**/*.md",
    "./docs/schema.json#/$defs/DecisionFrontmatter": "docs/decisions/**/*.md",
    "./docs/schema.json#/$defs/PlanFrontmatter": "docs/plans/**/plan.md",
    "./docs/schema.json#/$defs/PhaseBriefFrontmatter": "docs/plans/**/phase-*.md",
    "./docs/schema.json#/$defs/ResearchFrontmatter": "docs/research/**/*.md"
  }
}
```

### 4.2 Git Hook & CI Validation (`pre-commit` & `lychee`)

Automated validation is managed via standard [**`pre-commit`**](https://pre-commit.com/) using [**`check-jsonschema`**](https://github.com/python-jsonschema/check-jsonschema) defined in `.pre-commit-config.yaml`:

```yaml
repos:
  - repo: https://github.com/python-jsonschema/check-jsonschema
    rev: 0.31.2
    hooks:
      - id: check-metaschema
        name: Validate JSON Schema Metaschema
        files: ^docs/schema\.json$
      - id: check-jsonschema
        name: Validate Architecture Docs
        files: ^docs/architecture/.*\.md$
        types: [markdown]
        args: ["--schemafile", "docs/schema.json#/$defs/ArchitectureFrontmatter"]
      - id: check-jsonschema
        name: Validate Decision Docs
        files: ^docs/decisions/.*\.md$
        types: [markdown]
        args: ["--schemafile", "docs/schema.json#/$defs/DecisionFrontmatter"]
      - id: check-jsonschema
        name: Validate Plan Docs
        files: ^docs/plans/[^/]+/plan\.md$
        types: [markdown]
        args: ["--schemafile", "docs/schema.json#/$defs/PlanFrontmatter"]
      - id: check-jsonschema
        name: Validate Phase Brief Docs
        files: ^docs/plans/[^/]+/phase-.*\.md$
        types: [markdown]
        args: ["--schemafile", "docs/schema.json#/$defs/PhaseBriefFrontmatter"]
      - id: check-jsonschema
        name: Validate Research Docs
        files: ^docs/research/.*\.md$
        types: [markdown]
        args: ["--schemafile", "docs/schema.json#/$defs/ResearchFrontmatter"]
```

To install the git hook locally:
```bash
pre-commit install
```

To run validation across all documents manually:
```bash
pre-commit run --all-files
```

In addition, [**`lychee`**](https://github.com/lycheeverse/lychee) runs in CI (`.github/workflows/docs-lint.yml`) on every pull request to verify that all internal cross-references and markdown links resolve without broken links.
