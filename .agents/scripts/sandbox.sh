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

# Run the passed command inside the hardened bubblewrap sandbox
exec bwrap \
  --ro-bind / / \
  --dev /dev \
  --proc /proc \
  --bind /tmp /tmp \
  --bind "$WORKSPACE" "$WORKSPACE" \
  "${EXTRA_BINDS[@]}" \
  --ro-bind "$WORKSPACE/.agents/rules" "$WORKSPACE/.agents/rules" \
  --ro-bind "$WORKSPACE/.agents/scripts" "$WORKSPACE/.agents/scripts" \
  --ro-bind "$WORKSPACE/.agents/skills" "$WORKSPACE/.agents/skills" \
  --chdir "$WORKSPACE" \
  "$@"
