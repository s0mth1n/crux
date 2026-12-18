#!/bin/sh
# Prints the crux core (the body of skills/crux/SKILL.md) into the session context.
# Never fails a session: any problem means no output and exit 0.
f="${CLAUDE_PLUGIN_ROOT:-$(dirname "$0")/..}/skills/crux/SKILL.md"
[ -r "$f" ] || exit 0
awk 'c>=2 {print; next} /^---$/ {c++}' "$f"
exit 0
