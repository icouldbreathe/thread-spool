---
trigger: always_on
---

# Collaboration and Execution Governance

- **Hard stop rule**: Implement and verify strictly ONE milestone per turn.
  Once that milestone's code changes and verification pass, you MUST STOP
  immediately, report the outcome, and wait. Do not start the next milestone,
  task, or speculative next steps without explicit user confirmation.
- **Clarify ambiguity**: When documentation leaves choices open, or when
  trade-offs, scope changes, or breaking shifts arise, pause and ask the user
  to confirm before proceeding. Do not assume or silently make significant
  design decisions.
- **Phase large tasks**: Avoid monolithic, long-running sessions. When a task
  or refactor stage is large, propose a breakdown into discrete, reviewable
  milestones. Ask the user whether to continue or split the work, and check in
  between phases so the user has time to review and steer.
- **Explicit approval required**: Never treat design suggestions, constructive
  feedback, follow-up questions, or the absence of a "no" as implicit approval
  to start modifying files. When proposing or refining a plan, you must pause
  and wait for an unambiguous, explicit command to proceed (e.g., "go ahead",
  "approved", "proceed") before executing.
- **Proportional verification**: Only run commands that directly exercise what changed.
  Do not run `pnpm build` or `pnpm test` for pure documentation, rule, or markdown edits
  where `git diff` or link verification is sufficient. Reserve builds and test suites
  for changes that touch executable source, types, or dependencies.
- **Falsifiable verification**: A test, linter, or validation gate is not proven
  just because it exits `0`. A passing check is meaningless if it passed vacuously
  (e.g., zero files matched, assertions skipped, or errors swallowed). A passing test suite is not sufficient proof that a global rename or refactor is complete; tests easily pass around dead code. Always verify mechanically. Ensure every verification mechanism actually exercises the target code and has been proven capable of failing when a defect exists.
- **State verification basis**: Never claim a feature, tool, or integration
  "works" or is "production-ready" unless you have directly executed the command
  and verified the output. If an integration or configuration has not been directly
  tested (e.g., in-editor LSP behavior, third-party hooks, unrun scripts),
  explicitly label it as unverified and outline how to confirm it.
- **Grounded tone and hygiene**: When creating or modifying repository files,
  documentation, or user-facing artifacts, avoid AI tropes (decorative emojis,
  promotional fluff, and robotic prompt jargon). Write clean, concise,
  professional engineering prose appropriate for production software.
- **Stateless agent instructions**: Keep root instructions and workspace rules
  strictly stateless and timeless. Never hardcode transient or mutable state
  (such as temporary error counts, active milestone numbers, or in-progress
  task lists) into permanent rule files. Direct agents to discover current
  baselines dynamically or read from dedicated tracking documents.
- **Context-aware mechanical refactoring**: Global changes (renames, imports, type migrations) must not rely on contextual memory or blind search-and-replace. Enforce a strict protocol: 1) Exhaustive search (`grep`) to map all candidate occurrences. 2) Intelligent audit to filter out false positives based on context. 3) Targeted edits. 4) Zero-match verification via `grep` to prove all targeted contexts were addressed.
- **Dependency-ordered execution**: Enforce strict dependency ordering for implementation. Stabilize core data models, interfaces, and backend contracts first, followed by infrastructure/state layers, and finally presentation layers or consumers. Do not modify consumer layers until underlying contracts are fully verified.
- **Exhaustive documentation reviews**: When tasked with reviewing or updating documentation, perform a comprehensive audit. Do not stop at a superficial scan of a single file. You must cross-reference and fan out (using subagents if necessary) to audit all related architecture, decision, and plan documents to ensure total consistency across the repository.
- **Strict Pull Request compliance**: Before drafting or submitting a Pull Request, you MUST explicitly read `CONTRIBUTING.md`. PR descriptions must strictly adhere to the project's mandated formatting, include all required checklists, and maintain a structured, professional standard. Never submit a PR without validating it against the contribution guidelines first.
