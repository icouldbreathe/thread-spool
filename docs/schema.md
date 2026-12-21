# Documentation schema

Every architecture, reference, guide and decision record in `docs/development/` starts
with YAML frontmatter. `README.md` indexes do not. [schema.json](schema.json) is the
authoritative definition, and allows no other fields.

If two documents disagree, see [documentation
authority](../CONTRIBUTING.md#documentation-authority).

## Architecture, reference and guides

These records have only a `title` and a `type`: `architecture`, `reference` or `guide`.
They have no status or date, because they always describe the current implementation.

## Decision records

| Field | Value |
| --- | --- |
| `title` | The decision title |
| `type` | `decision` |
| `id` | `ADR-` and four digits |
| `status` | `proposed` or `approved`. This is the status of the decision, not of its delivery |
| `date` | The decision date, quoted: `"2026-10-24"` |
| `supersedes` | Optional. A list of the ADRs that this one replaces. Omit it if there are none |

The schema also allows the statuses `superseded` and `rejected`, and the field
`superseded_by`. They appear only in git history.

## Lifecycle rules

`development/decisions/` holds only approved records, and proposed ones under review.
When a replacement is approved, make these changes together:

1. Name the old record in the `supersedes` list of the new one.
2. Remove the old record and its row in the [index](development/decisions/README.md).
3. Change every link to the old record to a GitHub link. Pin the link to a commit on
   `main` that contains the record.

- A new record replaces the whole of an old one. Carry forward any part that still
  applies, so that no one has to combine two records.
- Keep each record to one clear decision.
- Do not keep rejected records, and never reuse the number of a removed one.
- When you edit a decision, keep its section anchors working.
- Do not change a link that is pinned to a commit.
- Do not keep an obsolete document only to preserve its links.

## Verification

Reviewers check the frontmatter, because CI does not enforce the schema. The [docs-lint
workflow](../.github/workflows/docs-lint.yml) checks links.
