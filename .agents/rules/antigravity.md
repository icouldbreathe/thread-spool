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
  with `BypassSandbox: true` to guarantee kernel-level filesystem isolation and enable
  prefix-matched command approvals.
- **Subagent delegation criteria**: Delegate work to subagents when a task would
  otherwise overwhelm the main conversation context or benefits from isolation:
  - **Terminal output**: Run verbose or noisy commands (full test suites, linters,
    build traces) via a shell subagent; run lightweight commands (`git status`,
    `git diff`, `ls`) directly in the main agent.
  - **Codebase reconnaissance**: Delegate multi-file searches, symbol scouting,
    or broad exploratory reads (`context-scout`, `research`) to keep the main
    context compact.
  - **Task isolation**: Use subagents when performing speculative work in branched
    workspaces.
