---
name: shell-runner
description: Run terminal commands via an isolated lightweight subagent to protect the main conversation context from log noise. Use whenever running builds, tests, linters, or status checks.
---

# Shell Runner Protocol

Use this skill **only** when executing commands that produce verbose or noisy output (such as full test suites, multi-package builds, or linters).

Do **not** use a subagent for simple, low-output commands (such as `git status`, `git diff`, `git log`, `mv`, `ls`, or targeted link checks). Run those directly in the main agent using `run_command` with `.agents/scripts/sandbox.sh <command>` and `BypassSandbox: true`.

## 1. Subagent Delegation
When running verbose commands, launch a subagent with:
- **Model**: `flash_lite`
- **Role**: `Shell Runner & Output Synthesizer` (keep this consistent; do not invent dynamic roles)
- **Write Tools**: Enabled (to run commands)

## 2. Command Rules & Sandbox Isolation
To avoid broken internal daemon sockets while guaranteeing filesystem isolation on Linux:
- Use `BypassSandbox: true`
- Execute commands through the sandbox wrapper:
  ```bash
  .agents/scripts/sandbox.sh <command>
  ```
  *(Mounts the entire filesystem read-only; only `/tmp` and the workspace are writable).*
- Prefer compact/silent flags where possible:
  - Tests: `pnpm run test:summary` or `vitest run --reporter=minimal`
  - Verification: `pnpm run verify`
  - Linting: `eslint src --quiet`

## 3. Reporting Rules
The subagent must never return full raw terminal logs to the parent agent.
- **If exit code is 0 (Success)**:
  Return only a single confirmation line:
  `✓ SUCCESS: <command> — <metrics/summary, e.g. "25 tests passed in 1.1s">`
- **If exit code is non-zero (Failure)**:
  Extract and report only the actionable error details:
  - Command that failed and exit code.
  - File path and line number.
  - Exact error message / assertion failure.
  - Strip all passing tests, boilerplate banners, and unrelated stack frames.

## 4. Lifecycle Cleanup
Once the subagent sends its final response, the caller should terminate the subagent to prevent open idle tabs in the UI.
