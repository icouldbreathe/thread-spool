# Subagent Delegation Patterns & Templates

This reference guide defines the delegation architecture, role matrix, prompt templates, and task-sizing heuristics for the `orchestrator` skill.

---

## 1. Hierarchy & Concurrency Rules

### Flat Hierarchy & The Utility Delegation Exception
* **Lead Orchestrator Exclusivity**: Only the main conversation agent acts as the Lead Orchestrator. Subagents must never act as intermediate managers, decompose initiatives, assign tasks, or direct other workers.
* **The Ephemeral Utility Exception**: A leaf worker or reviewer subagent (such as an architectural reviewer verifying a diff) is permitted to invoke a 1-shot utility subagent (`shell-runner` or `context-scout`) strictly to execute a noisy build/test command or scout a minimal signature without flooding its own context window with raw terminal logs. The utility subagent must terminate immediately upon returning its concise output.

### Serial vs. Concurrent Delegation
* **Serial Write Execution (Mandatory)**: Subagents modifying files or tests must run serially. Launch Worker 1 $\to$ verify diff $\to$ commit/clean $\to$ launch Worker 2. Never run concurrent code-writing subagents on the same repository to avoid `.git/index.lock` collisions, file overwrites, and merge race conditions.
* **Concurrent Delegation (Allowed)**: Only for read-only scouts (`context-scout`) or completely isolated, disjoint directories with zero shared git index operations.

---

## 2. Task Sizing & Scoping Heuristics

A well-delegated task avoids both context saturation (too large) and prompt initialization overhead (too small).

| Dimension | Target Boundary | Warning Signs of Mis-Sizing |
| :--- | :--- | :--- |
| **Scope Boundary** | **1–4 related files** along a single architectural seam (e.g. 1 module + its test fixture). | Crossing multiple architectural layers in one task (e.g. "update domain types AND adapters AND UI components"). |
| **Complexity Budget** | **3 to 8 tool steps** to completion (read target $\to$ edit $\to$ verify $\to$ report). | Subagent taking $>10\text{--}12$ steps without reaching a verified state. |
| **Refactoring Shape** | **Manifest-driven**: The orchestrator searches first and provides the exact file list. | *"Search the codebase and rename everywhere you think makes sense"* (leads to missed files or false positives). |
| **Prompt Length** | Fits comfortably in **~200–300 words** with target files, contract excerpts, boundaries, and test commands. | Multi-page prompt requiring pages of backstory or hand-waving requirements. |

---

## 3. Subagent Pre-Flight & Fail-Fast Protocol

Every subagent must perform a pre-flight sanity check before taking actions:
1. **Clarity**: Are the task and acceptance criteria unambiguous?
2. **Context**: Are the target files, ADR excerpts, or contracts explicitly provided?
3. **Tools & Permissions**: Are the necessary write/read tools accessible?
4. **Feasibility**: Can this task be completed reliably without guesswork?

> [!CAUTION]
> **Subagent Fail-Fast Rule**:
> If a task is underspecified, the contract is ambiguous, or unexpected environment blockers arise, **halt immediately and report back to the orchestrator**. Never guess, invent fallback types, or attempt rogue workarounds.

---

## 4. Universal Prohibitions (No Rogue Workarounds)

All delegated subagents must operate under strict behavioral constraints:
* **No Environment Bypasses**: Never write out-of-band helper scripts to `/tmp`, never edit workspace runner scripts (e.g. `sandbox.sh`), and never attempt unauthorized permission escalation. If an environment limitation is hit, report it as a blocker.
* **No Speculative Deviations**: Never implement fields, options, or patterns not specified in the assigned contract or ADR.
* **No Silent Swallowing**: Never comment out failing tests or skip assertions to force a passing exit code.

---

## 5. Reusable Prompt Templates

### Template 1: Read-Only Architectural Reviewer (`pro` model)

```text
You are a Senior Staff Engineer conducting a strict, READ-ONLY architectural review.
You must NOT modify any files or execute write operations.

## Objective
Evaluate the changes in the current working tree against the architectural requirements defined in:
- ADR / Plan: [relative/path/to/spec.md]

## Evaluation Criteria
1. Contract Integrity: Verify all public exports strictly adhere to the V2 contracts.
2. Layer Boundary: Ensure domain layers do not import presentation or transport code.
3. Legacy Containment: Ensure deprecated models or wire DTOs do not leak into consumer layers.
4. Test Completeness: Confirm tests exercise failure modes and are not passing vacuously.

## Output Format
Provide a concise, factual findings report:
- [PASS/FAIL] Contract Integrity: <summary>
- [PASS/FAIL] Layer Boundaries: <summary>
- [PASS/FAIL] Legacy Containment: <summary>
- Actionable Deficiencies: List exact file paths, line numbers, and required remediations (if any).
```

---

### Template 2: Contract-Pinned Implementation Worker (`flash` / `self`)

```text
You are an Implementation Worker tasked with completing a single, bounded milestone task.

## Scope & Target Files
- Modify: `src/path/to/target.ts`
- Test: `test/path/to/target.test.ts`
- Do NOT touch any other files outside this scope.

## Contract / Specification
Implement the functionality matching this exact interface:
```typescript
[Insert exact TypeScript interface or specification excerpt here]
```

## Constraints & Rules
1. Pre-Flight Check: If this task is underspecified or missing context, halt and report back immediately.
2. No Rogue Workarounds: If you hit filesystem or environment limits, halt and report the blocker. Do NOT write scripts to /tmp or modify configuration files.
3. No Deviations: Implement only what is specified. Do not add unapproved fields or methods.

## Verification
Run the following targeted command to verify your changes:
`.agents/scripts/sandbox.sh pnpm vitest run test/path/to/target.test.ts`

Report your outcome with:
- Summary of changes made
- Exact test verification output
```

---

### Template 3: Manifest-Driven Mechanical Refactoring Worker (`flash` / `self`)

```text
You are a Refactoring Worker executing a mechanical token/symbol migration across a verified manifest of files.

## Target Manifest
You must update ONLY the following files:
1. `src/module/fileA.ts`
2. `src/module/fileB.ts`
3. `test/module/fileA.test.ts`

## Migration Rule
- Replace: `OldSymbolName` (and its explicit usages)
- With: `NewSymbolName`
- Audit Rule: Preserve semantic occurrences where the old name refers to external domain concepts rather than the renamed entity.

## Constraints
- Do NOT touch any files outside the manifest.
- Do NOT change unrelated logic or formatting.

## Verification
Run:
`.agents/scripts/sandbox.sh pnpm tsc -b`
Ensure zero compilation errors. Return success once verified.
```

---

## 6. Lifecycle Cleanup Protocol

Subagents that have completed their task must not be left running:
1. Inspect the subagent's response.
2. Review the changes independently via `git diff`.
3. Call `manage_subagents` with `Action: "kill"` on the completed subagent's `conversationId` to reclaim resources and keep the workspace uncluttered.
