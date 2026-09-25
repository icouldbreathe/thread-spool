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
