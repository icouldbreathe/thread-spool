#!/usr/bin/env bash
set -euo pipefail

# Resolve workspace root relative to this script
WORKSPACE="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"

# Run the passed command inside the hardened bubblewrap sandbox
exec bwrap \
  --ro-bind / / \
  --dev /dev \
  --proc /proc \
  --bind /tmp /tmp \
  --bind "$WORKSPACE" "$WORKSPACE" \
  --ro-bind "$WORKSPACE/.agents/rules" "$WORKSPACE/.agents/rules" \
  --ro-bind "$WORKSPACE/.agents/scripts" "$WORKSPACE/.agents/scripts" \
  --ro-bind "$WORKSPACE/.agents/skills" "$WORKSPACE/.agents/skills" \
  --chdir "$WORKSPACE" \
  "$@"
