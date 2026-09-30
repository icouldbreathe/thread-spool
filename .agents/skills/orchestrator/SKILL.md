---
name: orchestrator
description: >-
  Lead orchestrator runbook for coordinating complex, multi-step refactors and architectural migrations.
  Use when managing multi-agent refactoring, enforcing dependency-ordered layer sequencing,
  delegating bounded tasks to leaf subagents, inspecting git diffs, and executing mechanical verification gates.
  Also triggered by the /orchestrator slash command.
---

# Lead Orchestrator Protocol

Use this skill when acting as the technical lead orchestrator for complex refactors, structural migrations, or multi-step engineering initiatives.

---

## Trigger Boundary

* **TRIGGER IMMEDIATELY FOR**:
  * Multi-step refactors and codebase migrations touching multiple files or architectural layers.
  * Coordinating multiple subagents across planning, implementation, and review phases.
  * Broad cross-file token renames, API deprecations, or model overhauls.
  * Direct invocation via the `/orchestrator` slash command.
* **DO NOT TRIGGER FOR**:
  * Single-file bug fixes or minor CSS/copy adjustments.
  * Direct command executions that don't involve architecture changes.
  * Pure research or exploratory questions that don't alter repository code.

---

## Protocol 1: Orchestrator Mindset & Turn Authority

1. **Skeptical Technical Gatekeeper**:
   * Never treat a subagent's `exit 0`, test pass, or "looks good" claim as proof of architectural compliance. Tests pass easily around dead code or obsolete assertions.
   * You personally own accountability for every change committed to the branch.
2. **Clean Baseline Check at Milestone Start**:
   * Before modifying files or dispatching workers, run `git status --short`.
   * If unstaged or uncommitted changes exist from a prior turn or experiment, resolve them (commit, stash, or ask the user) before introducing new milestone changes.
3. **Hard Stop Turn Discipline**:
   * Implement and verify strictly **ONE milestone per turn**.
   * Once that milestone's changes and verification pass, you must **STOP immediately**, report the outcome, and await explicit user confirmation. Do not proceed to the next milestone without approval.
4. **Grounded, Objective Reporting**:
   * Ban promotional cheerleading, decorative fluff, or premature declarations of success.
   * Report factual ground truth: what was proven by command output, what was inspected in `git diff`, and what remains unverified.

---

## Protocol 2: Generalized Dependency-Ordered Execution

Enforce strict layer ordering. Downstream consumer layers must never be modified while upstream contracts or test fixtures are shifting:

$$\text{Core Contracts / Data Models} \longrightarrow \text{Infrastructure / Dependencies / Adapters} \longrightarrow \text{State / Logic / Services} \longrightarrow \text{Presentation / Consumers / UI} \longrightarrow \text{Docs / Cleanup}$$

1. **Core / Contracts First**: Define interfaces, payload schemas, and validation contracts.
2. **Infrastructure & Mocks Second**: Build and compile test fixtures, adapters, and mock APIs against the new contracts.
3. **State & Logic Third**: Implement hooks, state machines, and business logic consuming the stabilized contracts.
4. **Presentation & Consumers Fourth**: Wire UI components and consumer endpoints once underlying layers compile cleanly.
5. **Documentation & Cleanup Fifth**: Update architectural plans, API documentation, and remove deprecated exports.

> [!CAUTION]
> **Ambiguity Halt Rule**:
> If an ADR or architectural document leaves an interface detail, payload field, or edge-case behavior ambiguous, **HALT immediately**. Do not guess, and do not delegate guesses to subagents. Formulate the design choice and ask the user to clarify before proceeding.

---

## Protocol 3: Flat Hierarchy & Delegation Architecture

Detailed guidelines, role definitions, and prompt templates are documented in [delegation-patterns.md](./references/delegation-patterns.md).

1. **Flat Hierarchy & The Utility Exception**:
   * Only the main conversation agent acts as the Lead Orchestrator. Subagents must never act as intermediate managers, decompose tasks, or direct other worker subagents.
   * **Utility Offloading Exception**: A worker or reviewer subagent is permitted to invoke a 1-shot utility subagent (`shell-runner` or `context-scout`) strictly to run a noisy command or scout a signature to protect its own context from terminal log pollution.
2. **Serial Delegation for Code Changes**:
   * Code-writing subagents must be launched serially (Worker 1 $\to$ verify diff $\to$ Worker 2) to prevent `.git/index.lock` collisions and race conditions.
   * Concurrent delegation is reserved strictly for read-only scouts or disjoint files.
3. **Task Sizing Heuristic**:
   * **Scope**: 1–4 related files along a single seam.
   * **Budget**: 3–8 tool steps to completion.
   * **Prompt**: Concise (~200–300 words), contract-pinned, with exact target files, negative boundaries, and a single test command.
   * **Mechanical Work**: Always manifest-driven (the orchestrator runs `grep` first and feeds the explicit file list).
4. **Universal Subagent Constraints**:
   * **Pre-Flight Sanity Check**: Subagents must fail fast and report blockers if requirements are unclear or tools are missing.
   * **No Rogue Workarounds**: Subagents must never write scripts to `/tmp`, modify runner scripts, or attempt unauthorized bypasses.
5. **Subagent Lifecycle Cleanup**:
   * Terminate completed subagents via `manage_subagents` with `Action: "kill"` once their output has been verified to prevent open zombie sessions.

---

## Protocol 4: Hybrid Verification Model

Detailed verification procedures, mechanical refactoring steps, and review checklists are documented in [verification-protocol.md](./references/verification-protocol.md).

```mermaid
flowchart LR
    A[Noisy Commands\nFull builds & tests] -->|Delegate to| SR[shell-runner subagent]
    B[Deep Spec Audit\nCross-file ADR check] -->|Delegate to| ROR[pro Reviewer subagent\nRead-Only]
    C[Diff & Sanity\ngit status & git diff] -->|Direct execution| Lead[Lead Orchestrator]
    D[Zero-Match Proof\ngrep confirmation] -->|Direct execution| Lead
```

1. **Delegate Noisy Execution**:
   * Run full test suites, multi-package builds, and linters through `shell-runner` (or isolated runner subagents) to protect the main orchestrator context from terminal spam.
2. **Delegate Deep Architectural Reviews**:
   * Dispatch a read-only `pro` reviewer subagent to evaluate cross-file changes against ADRs without modifying files.
3. **Personally Inspect the Diff**:
   * Before declaring any milestone complete, the lead orchestrator must directly execute:
     ```bash
     git status --short
     git diff --stat
     ```
   * Confirm changes match the scope, verify no unintended files were touched, and check for clean compilation (`tsc -b`).
4. **Context-Aware Mechanical Refactoring Loop**:
   * Step 1: Exhaustive discovery via `grep`/`ripgrep`.
   * Step 2: Context audit to filter false positives.
   * Step 3: Targeted manifest-driven edits.
   * Step 4: Zero-match grep proof to mechanically confirm elimination.

---

## Protocol 5: Session Continuity & Tracking

Detailed hand-off brief formats are documented in [handoff-template.md](./references/handoff-template.md).

* Track live project state in `.agents/context.local.md` across milestones.
* When concluding a session or handing off to a new turn, update `.agents/context.local.md` with completed milestones, active next steps, pinned ADR references, and active environment constraints.
