# Working on Thread Spool

## Read for the task

- Task issue or issue-derived brief: read first for scope and acceptance criteria; report missing context rather than invent requirements or approval.
- [CONTRIBUTING.md](CONTRIBUTING.md): read for workflow, shared context, authority and PR expectations.
- [Development guide](DEVELOPMENT.md): read for setup, verified commands and task routing.
- [Architecture overview](docs/development/ARCHITECTURE.md): read to locate responsibilities and dependency boundaries.
- [Reference](docs/development/reference/): read the relevant subject for implemented interfaces and behavior.
- [Guides](docs/development/guides/): read the relevant procedure when performing that work.
- [Decisions](docs/development/decisions/README.md): read applicable records for choices, rationale and constraints.
- [Documentation schema](docs/schema.md): read when editing topical documentation records.

## Operating instructions

Use configured tool access for the task. Follow referenced discussions when they
supply relevant rationale or unresolved questions; do not reconstruct them on
every start. Identify missing context instead of inventing it.

Preserve lasting outcomes in code, checks, architecture and ADRs; leave unfinished
work in shared tracking. Temporary plans, research and handoffs belong to the
contributor's chosen tools or workspace; a tool's plan requirement does not imply
a repository documentation location.

Apply checked-in issue/PR templates through CLI or API and verify submitted
content. Prepare GitHub updates locally unless the human running the agent has
instructed publication. Carry out already delegated actions without repeated
confirmation.

## Agent skills

### Issue tracker

For issue operations, use GitHub Issues as configured in
[docs/agents/issue-tracker.md](docs/agents/issue-tracker.md).

### Triage labels

For triage, use the role mapping in
[docs/agents/triage-labels.md](docs/agents/triage-labels.md).

### Domain docs

For domain terminology and decisions, follow the single-context layout in
[docs/agents/domain.md](docs/agents/domain.md).
