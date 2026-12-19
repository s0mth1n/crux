#!/bin/sh
# Prints the crux core (the body of skills/crux/SKILL.md) into the session context.
# Off by default: the core costs about +30% tokens on Claude haiku for no net score gain (docs/EVIDENCE.md).
# Set CRUX_CORE=1 (for example in the "env" block of Claude settings) to turn it on.
# Never fails a session: any problem means no output and exit 0.
[ "${CRUX_CORE:-}" = 1 ] || exit 0
f="${CLAUDE_PLUGIN_ROOT:-$(dirname "$0")/..}/skills/crux/SKILL.md"
[ -r "$f" ] || exit 0
awk 'c>=2 {print; next} /^---$/ {c++}' "$f"
exit 0
