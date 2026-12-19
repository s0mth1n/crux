#!/bin/sh
# Prints the crux core (the body of skills/crux/SKILL.md) into the session context.
# On by default. Set CRUX_CORE=0 (for example in the "env" block of Claude settings) to turn it off.
# Never fails a session: any problem means no output and exit 0.
[ "${CRUX_CORE:-1}" = 0 ] && exit 0
f="${CLAUDE_PLUGIN_ROOT:-$(dirname "$0")/..}/skills/crux/SKILL.md"
[ -r "$f" ] || exit 0
awk 'c>=2 {print; next} /^---$/ {c++}' "$f"
exit 0
