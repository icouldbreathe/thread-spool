---
trigger: always_on
---

# Antigravity Platform Conventions

- **No polling / Rely on reactive wakeups**: Never call `manage_subagents` or `manage_task`
  in a loop to wait for subagents or background tasks to complete. Rely strictly on the platform's
  reactive wakeup mechanism. After launching a subagent or long-running command,
  immediately stop calling tools and wait for the system notification. Polling
  causes repeated "Found Subagent" announcement spam in the user's IDE.
- **Sandbox execution**: Always execute shell commands through `.agents/scripts/sandbox.sh`
  with `BypassSandbox: true` (the native Antigravity daemon resets socket connections on Arch Linux).
  The sandbox mounts the host filesystem read-only (with only `/tmp` and the workspace writable),
  automatically configures SSH credentials, and supports direct commands or quoted pipelines/chains
  (e.g., `.agents/scripts/sandbox.sh pnpm test` or `.agents/scripts/sandbox.sh "pnpm test && pnpm lint"`).
  Always maintain prefix matching by running `.agents/scripts/sandbox.sh <command>`.
- **Subagent delegation criteria**: Delegate work to subagents when a task would
  otherwise overwhelm the main conversation context or benefits from isolation. Enforce strict separation of concerns:
  - **Read-Only Reviews**: Review subagents must be strictly read-only. Never instruct an agent to "review and fix" simultaneously.
  - **Context & Boundaries**: Provide subagents with strict operational boundaries and sufficient context to perform their task, either by explicitly writing out the requirements in the prompt or pointing them to the specific files they must read.
  - **Contract-Pinned Prompts**: Pin subagent instructions to specific ADRs and explicitly forbid speculative architectural deviations.
  - **Orchestrator Skepticism**: The lead orchestrator must independently verify subagent work via `git diff` or mechanical checks. Do not blindly trust a subagent's `exit 0` or completion claim.
  - **Terminal output**: Run verbose or noisy commands (full test suites, linters,
    build traces) via a shell subagent; run lightweight commands (`git status`,
    `git diff`, `ls`) directly in the main agent.
  - **Codebase reconnaissance**: Delegate multi-file searches, symbol scouting,
    or broad exploratory reads (`context-scout`, `research`) to keep the main
    context compact.
  - **Task isolation**: Use subagents when performing speculative work in branched
    workspaces.
- **Subagent fail-fast protocol**: When acting as a subagent, always perform a pre-flight check before executing. Evaluate whether the task is well-defined, the boundaries make sense, sufficient context is provided, and the necessary tools are available. If a task is too large, lacks context, or cannot be completed reliably, halt immediately and report the blocker back to the orchestrator earlier rather than later. Do not attempt a flawed, guessed, or incomplete execution.
