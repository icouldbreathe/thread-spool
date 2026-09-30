#!/usr/bin/env bash
set -euo pipefail

# Resolve workspace root relative to this script
WORKSPACE="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"

# Collect additional binds (e.g. for external gitdir in worktrees)
EXTRA_BINDS=()
if [ -e "$WORKSPACE/.git" ]; then
  GIT_DIR="$(git -C "$WORKSPACE" rev-parse --absolute-git-dir 2>/dev/null || true)"
  GIT_COMMON_DIR="$(git -C "$WORKSPACE" rev-parse --git-common-dir 2>/dev/null || true)"
  if [ -n "$GIT_DIR" ] && [ -d "$GIT_DIR" ]; then
    EXTRA_BINDS+=(--bind "$GIT_DIR" "$GIT_DIR")
  fi
  if [ -n "$GIT_COMMON_DIR" ] && [ -d "$GIT_COMMON_DIR" ]; then
    EXTRA_BINDS+=(--bind "$GIT_COMMON_DIR" "$GIT_COMMON_DIR")
  fi
fi

# Ensure user-owned SSH config is used inside the user namespace
SSH_OPTS=()
if [ -f "$HOME/.ssh/config" ]; then
  SSH_OPTS=(--setenv GIT_SSH_COMMAND "ssh -F $HOME/.ssh/config")
fi

# Base bubblewrap invocation:
# Mounts the root filesystem read-only to isolate the host,
# with only /tmp and the active workspace writable.
BWRAP_CMD=(
  bwrap
  --ro-bind / /
  --dev /dev
  --proc /proc
  --bind /tmp /tmp
  --bind "$WORKSPACE" "$WORKSPACE"
  "${EXTRA_BINDS[@]}"
  "${SSH_OPTS[@]}"
  --ro-bind "$WORKSPACE/.agents/scripts/sandbox.sh" "$WORKSPACE/.agents/scripts/sandbox.sh"
  --chdir "$WORKSPACE"
)

# Dispatch command execution:
# 1. No arguments: launch interactive bash in sandbox
# 2. Single argument: execute via bash -c to support pipelines, chains, redirects
# 3. Environment assignments at start (e.g. VAR=val cmd): wrap with env
# 4. Multi-argument direct execution
if [ $# -eq 0 ]; then
  exec "${BWRAP_CMD[@]}" bash
elif [ $# -eq 1 ]; then
  exec "${BWRAP_CMD[@]}" bash -c "$1"
elif [[ "$1" =~ ^[a-zA-Z_][a-zA-Z0-9_]*= ]]; then
  exec "${BWRAP_CMD[@]}" env "$@"
else
  exec "${BWRAP_CMD[@]}" "$@"
fi
