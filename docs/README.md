# Thread Spool Documentation

## Current status

Planning is organized into eight strategic refactors. Refactor 1, the
verification foundation, is complete; refactor 2, client/UI seam extraction,
is the next planned work.

## Start here

1. Read the [Strategic Refactor Roadmap](roadmap/refactor-roadmap.md) to see
   the delivery sequence and current gate.
2. Read [Decision 0001: Comment Model v2](decisions/0001-comment-model-v2.md)
   to understand the approved domain-model direction.
3. Read the [Target Library Architecture](architecture/target-library.md) and
   [Integration Contract](architecture/integration-contract.md) before
   designing or implementing a refactor.
4. When a refactor is active, its scoped execution brief lives at
   [roadmap/active-refactor.md](roadmap/active-refactor.md).

## Authority order

When documents disagree, use this order:

1. Approved documents in `decisions/`
2. Current contracts in `architecture/`
3. Sequencing and gates in `roadmap/`
4. Historical evidence in `research/`

Research documents never override an approved decision or architecture
contract. Active-refactor briefs implement the higher-authority documents;
they do not redefine them.

## Document roles

| Location | Answers | Rules |
|---|---|---|
| `decisions/` | Why was this choice made? | Durable, approved decisions and their consequences. |
| `architecture/` | What must the completed library look like? | Current normative boundaries and contracts. |
| `roadmap/` | In what order will the work happen? | Strategic scope, dependencies, non-goals, and completion gates. |
| `roadmap/active-refactor.md` | What is the next bounded implementation task? | One active or planned execution brief at a time. |
| `research/` | What evidence informed the plan? | Dated or historical observations only. |

## Required headers

Architecture, decision, roadmap, and active-refactor documents use these
headers where applicable:

```md
## Status
Proposed | Planned | Active | Blocked | Complete | Superseded

## Authority
What this document decides or specifies.

## Depends on
Links to higher-authority documents.

## Non-goals
What this work intentionally does not change.
```

Unresolved choices belong in the roadmap as explicit blockers. Do not leave
`TODO`, “maybe”, or “not sure” language in approved decisions or architecture
contracts.
