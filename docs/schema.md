# Documentation frontmatter schema

Non-index architecture, reference, guide and decision records under
`docs/development/` begin with YAML frontmatter enclosed by `---`.
Navigation-only `README.md` indexes are exempt, including the development
entry point. User documentation under `apps/site/` does not use this schema. GitHub templates and contributor working notes do not use this schema.

[Schema JSON](schema.json) is the authoritative machine-readable definition,
using [JSON Schema Draft 2020-12](https://json-schema.org/draft/2020-12/schema).
Both defined frontmatter object types are closed (`additionalProperties: false`).

## Living records

Architecture maps implemented responsibilities, dependencies and boundaries.
Reference describes precise current interfaces/behavior. Guides explain procedures
for working with the implementation. All three use exactly these fields:

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `title` | string | Yes | Human-readable title |
| `type` | `architecture`, `reference` or `guide` | Yes | Document purpose |

Living records have no `status` or `updated` field. Git history records changes;
their role establishes that they describe the implementation.

## Decision records

ADRs record choices, rationale, alternatives and resulting constraints; metadata
describes governance of the record, not delivery. Approved rationale is preserved;
editorial/structural corrections require maintainer authorization.

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `title` | string | Yes | Decision title |
| `type` | `decision` | Yes | Fixed discriminator |
| `id` | string matching `^ADR-[0-9]{4}$` | Yes | Canonical identifier |
| `status` | `proposed`, `approved`, `superseded`, `rejected` | Yes | Decision lifecycle |
| `date` | `YYYY-MM-DD` string | Yes | Decision date |
| `supersedes` | string array or null | No | Earlier ADRs replaced |
| `superseded_by` | string array or null | No | Approved successors |

Relationship lists are non-empty with distinct `ADR-XXXX` identifiers, even for
one relationship. Omit or use null when none exists. Successors name earlier
records in `supersedes`; earlier records name all approved replacements in
`superseded_by`. For new succession relationships, each successor replaces every
record it names, carrying forward any decisions that remain applicable.
Do not supersede selected clauses or require readers to combine active fragments
of old and new records. Keep new records focused on clear decision boundaries.
Mark a predecessor superseded only after its replacement is approved.
Preserve historical decision identities, dates and succession links.

Quote dates in YAML (`date: "2026-10-24"`). Validators use string-preserving YAML
semantics or coerce legacy timestamp scalars to `YYYY-MM-DD` strings before JSON
Schema validation. Unquoted legacy dates remain valid under that normalization.

## Directory mapping

| Location | Type | Purpose |
| --- | --- | --- |
| [development/ARCHITECTURE.md](development/ARCHITECTURE.md) | `architecture` | Code map |
| [development/reference/](development/reference/) | `reference` | Current interfaces and behavior |
| [development/guides/](development/guides/) | `guide` | Practical procedures |
| [development/decisions/](development/decisions/README.md) | `decision` | Choices and rationale |

## Lifecycle rules

Decisions record what was decided, why and the resulting constraints.
Architecture/reference describe current implementation; guides explain how to
work with it. Issues and PRs track delivery. An unimplemented decision is a normal
delivery gap and needs no special action: do not rewrite the decision to match
code or implement behavior merely to close a documentation gap. A proposed
change that violates an approved decision's constraints requires a new or
superseding approved decision first.

When architecture/reference disagrees with implementation, source wins for
current facts and the document is corrected. A descriptive edit cannot repeal
a decision constraint: a core-to-React import violating ADR-0005 is a code defect
to track, not a new permitted dependency. Retain the constraint and label any
observed exception as a defect. Decision edits and delivery remain separate work.
See [CONTRIBUTING.md](../CONTRIBUTING.md#documentation-authority) for the shared workflow.

Update maintained links when documents or source files move, including Key source
modules. Preserve commit-pinned historical evidence at its original snapshot.
Maintain usable decision section anchors and relative links without retaining
obsolete working documents as compatibility stubs.

## Verification

`schema.json` exposes `#/$defs/LivingFrontmatter` and
`#/$defs/DecisionFrontmatter`. Frontmatter conformance is checked in review;
CI does not enforce the JSON Schema. No schema extraction/build tooling is required.

The existing [docs-lint workflow](../.github/workflows/docs-lint.yml) uses
[lychee](https://github.com/lycheeverse/lychee) to check Markdown links throughout
the documentation tree and repository/package/consumer entry points. Its
`docs/**/*.md` glob includes the new audience/purpose directories.
