# Documentation Frontmatter Schema

All documentation files in `docs/` (except `README.md` and this file) must begin with a YAML frontmatter block enclosed by `---`.

This document specifies the authoritative schema, field types, and allowed enum values for document metadata.

---

## 1. Type Definitions

```typescript
// Base schema present on all documentation files
interface BaseDocFrontmatter {
  title: string;
  type: "architecture" | "decision" | "plan" | "phase-brief" | "research";
}

// 1. docs/architecture/*.md
interface ArchitectureFrontmatter extends BaseDocFrontmatter {
  type: "architecture";
  status: "target" | "current" | "superseded";
  updated: string; // ISO date: YYYY-MM-DD
}

// 2. docs/decisions/*.md
interface DecisionFrontmatter extends BaseDocFrontmatter {
  type: "decision";
  id: string; // e.g. "ADR-0001"
  status: "proposed" | "approved" | "superseded" | "rejected";
  date: string; // ISO date: YYYY-MM-DD
  supersedes?: string | null;
  superseded_by?: string | null;
}

// 3. docs/plans/<initiative>/plan.md
interface PlanFrontmatter extends BaseDocFrontmatter {
  type: "plan";
  initiative: string; // kebab-case slug, e.g. "package-extraction"
  status: "draft" | "in-progress" | "completed" | "cancelled";
  active_phase: number | null;
  total_phases: number;
  issue?: number | string | null; // e.g. 12 or "#12"
}

// 4. docs/plans/<initiative>/phase-<N>-<topic>.md
interface PhaseBriefFrontmatter extends BaseDocFrontmatter {
  type: "phase-brief";
  initiative: string; // kebab-case slug, e.g. "package-extraction"
  phase: number;
  status: "draft" | "planned" | "in-progress" | "completed";
  depends_on?: string[]; // e.g. ["phase-03"]
}

// 5. docs/research/YYYY/YYYY-MM-DD-<topic>.md
interface ResearchFrontmatter extends BaseDocFrontmatter {
  type: "research";
  date: string; // ISO date: YYYY-MM-DD
  status: "frozen" | "active";
  context: string; // e.g. "Pre-extraction baseline audit"
}
```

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
