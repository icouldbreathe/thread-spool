# Milestone Hand-off & Session Continuity Template

This reference guide provides standard templates for cross-milestone hand-offs and maintaining session continuity via `.agents/context.local.md`.

---

## 1. Why Session Continuity Matters

In Antigravity, every new conversation session starts with a fresh conversation memory ("brain"). While permanent workspace rules (`.agents/rules/`) establish immutable invariants, mutable project state (current milestone progress, next steps, active blockers) must live in a dedicated tracking document.

* **Tracking Location**: `.agents/context.local.md` (at workspace root, git-ignored).
* **Update Cadence**: At the end of each completed milestone and whenever preparing a hand-off to a new session.

---

## 2. Standard Hand-Off Brief Template

When concluding a milestone or preparing a prompt for a new session, format the brief as follows:

````markdown
# Hand-off Brief: [Initiative Name] — Milestone [N]: [Milestone Title]

## 1. Baseline & Current State
- **Completed Milestones**:
  - [x] Milestone 1: [Brief summary of completed scope]
  - [x] Milestone 2: [Brief summary of completed scope]
- **Active Working Tree**: Clean, verified against commit `[short-hash]`.
- **Verified Metrics**: All [N] unit tests passing, clean TypeScript compilation (`tsc -b`).

## 2. Active Milestone Goals: Milestone [N+1]
Execute in strict dependency order:
1. **Step 1 (Core / Contracts)**: [Describe foundational changes, interfaces, or fixtures].
2. **Step 2 (Infrastructure / Adapters / State)**: [Describe wiring, hooks, or service layers].
3. **Step 3 (Consumers / UI)**: [Describe presentation components or external integrations].

## 3. Pinned Invariants & Architectural Specifications
- **Relevant Architecture Docs**:
  - [Doc Name](file:///path/to/docs/architecture/xxx.md)
  - [ADR Name](file:///path/to/docs/decisions/yyy.md)
- **Non-Negotiable Constraints**:
  - [Constraint 1: e.g. Domain layer must not import React]
  - [Constraint 2: e.g. No legacy DTO fields exposed in public exports]

## 4. Verification Gates
Commands that must pass before Milestone [N+1] can be declared complete:
- Types: `.agents/scripts/sandbox.sh pnpm tsc -b`
- Tests: `.agents/scripts/sandbox.sh pnpm vitest run [test-path]`
- Build: `.agents/scripts/sandbox.sh pnpm build`
- Zero-Match Proof: `.agents/scripts/sandbox.sh grep -rn "[DeprecatedToken]" src/ || true`

## 5. Active Environment Constraints / Blockers
- [Note any known sandbox, platform, or permission quirks so the next agent does not attempt rogue workarounds].
````

---

## 3. Rules for Hand-off Prompts in New Sessions

When launching a new session with an orchestrator prompt:
1. **Instruct the Agent to Read the Local Context**: Direct the agent to immediately read `.agents/context.local.md`.
2. **Reiterate the Turn Boundary**: Remind the agent of the hard stop rule (execute strictly ONE step/milestone at a time, then stop and await approval).
3. **Pin Model Selection**: Ensure the lead orchestrator uses an appropriate model (`pro` for complex refactors; `flash` for lightweight tracking).
