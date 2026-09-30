# Verification & Invariant Enforcement Protocol

This reference guide establishes the hybrid verification model, the 4-step mechanical refactoring protocol, and the orchestrator's independent diff-review checklist.

---

## 1. The Hybrid Verification Model

To maintain token budget in the orchestrator while avoiding the "rubber-stamp" failure mode, verification is divided into **execution** (delegated) and **inspection** (direct):

```mermaid
flowchart TD
    subgraph Delegated["Delegated Execution (Context Protection)"]
        A[Noisy Test Suites & Full Builds] -->|Runs via| ShellRunner[shell-runner subagent]
        B[Deep Architecture & ADR Audit] -->|Evaluates via| ReadOnlyReviewer[pro Reviewer subagent]
    end

    subgraph Direct["Direct Orchestrator Inspection (Ground Truth)"]
        C[git status --short]
        D[git diff --stat & targeted diff]
        E[Targeted Zero-Match Grep Proofs]
    end

    ShellRunner -->|Exit status & metrics| Lead[Lead Orchestrator]
    ReadOnlyReviewer -->|Findings report| Lead
    Direct --> Lead
    Lead -->|Objective, grounded verdict| User([User])
```

| Verification Activity | Owner | Purpose & Tooling |
| :--- | :--- | :--- |
| **Noisy Suites** (`pnpm test`, `build`, linters) | **Delegated** (`shell-runner`) | Prevents terminal output from flooding the main context window. Subagent returns only a compact pass summary or exact failure stack trace. |
| **Deep Architectural Audit** | **Delegated** (`pro` reviewer) | Evaluates multi-file cross-layer invariants against ADRs without consuming orchestrator tokens. Strictly read-only. |
| **Workspace Hygiene** | **Orchestrator** | Directly run `git status --short` to ensure no unexpected files were created or modified. |
| **Diff Inspection** | **Orchestrator** | Directly run `git diff --stat` and inspect modified chunks to ensure changes strictly match the assigned task. |
| **Zero-Match Proofs** | **Orchestrator** | Directly run `grep` to confirm complete elimination of deprecated symbols or legacy APIs. |
| **Final Milestone Verdict** | **Orchestrator** | The orchestrator never delegates the final verdict. It synthesizes runner outputs, diff inspection, and grep proofs into an objective report. |

> [!IMPORTANT]
> **The Golden Rule**: The orchestrator can delegate the *running* of checks, but it never delegates *accountability* for the diff. Never accept a subagent's `exit 0` at face value.

---

## 2. Context-Aware Mechanical Refactoring Protocol

Whenever executing a global rename, type migration, or symbol removal, never rely on contextual memory or unguided search-and-replace. Enforce this strict 4-step loop:

```mermaid
flowchart LR
    Step1["1. Exhaustive Discovery\ngrep / ripgrep"] --> Step2["2. Context Audit\nFilter false positives"]
    Step2 --> Step3["3. Targeted Edits\nManifest-driven"]
    Step3 --> Step4["4. Zero-Match Proof\nFalsifiable verification"]
```

### Step 1: Exhaustive Discovery
Map every single candidate occurrence across the repository:
```bash
grep -rnw "TargetSymbol" src/ test/ playground/
```
Build an explicit manifest of matching files and line numbers.

### Step 2: Context Audit
Filter out false positives before touching code. For example, if deprecating or renaming an internal `Api` abstraction:
* **Target matches**: `type CommentApi`, `createCommentApi()`, `interface CommentApiProps`
* **False positives**: `liveApi` (referring to a remote live HTTP endpoint, not the internal class), third-party `@/core/api` imports, or external API URLs.

### Step 3: Targeted Edits
Pass the pruned manifest of files to a worker subagent or execute direct replacements. The edits must target only the confirmed occurrences.

### Step 4: Zero-Match Falsifiable Proof
Mechanically prove that the deprecated or renamed token is completely eliminated from the target scope:
```bash
grep -rn "TargetSymbol" src/ test/ || echo "ZERO MATCHES CONFIRMED"
```
* If the command outputs matching lines: The refactor is incomplete. Remediate immediately.
* If the command outputs zero lines (exit code 1): The elimination is mechanically proven.

---

## 3. Orchestrator Diff-Review Checklist

Before presenting a milestone as complete to the user, the orchestrator must perform this 5-point sanity review:

1. **File Count & Seam Sanity (`git status --short`)**:
   Did the worker edit only the files it was authorized to touch? Are there stray `.orig`, `.swp`, or temporary files?
2. **Diff Shape & Scope (`git diff --stat`)**:
   Does the balance of insertions and deletions match expectations? Did the worker accidentally delete unrelated utility functions or documentation?
3. **Boundary Leakage**:
   Do any imports in `src/core/` touch React or DOM APIs? Do any components in `src/react/ui/` bypass client hooks to talk directly to transport layers?
4. **Falsifiable Test Coverage**:
   Did the test pass because it was actually updated to assert the new behavior, or did it pass vacuously because obsolete assertions were removed?
5. **Clean Compilation**:
   Did TypeScript compile cleanly with project references (`pnpm tsc -b`)?

---

## 4. Falsifiable Verification Gates

A test or verification gate is not proven just because it exits `0`. A passing check is meaningless if:
* Zero files matched the test pattern.
* Assertions were skipped or swallowed in `try / catch` blocks.
* Dead type aliases were left in unused files that weren't included in the build graph.

**Rule**: Whenever adding a new invariant or fixing a regression, ensure the test or check was proven capable of failing before the fix, or verify that the test explicitly asserts the new constraint.
