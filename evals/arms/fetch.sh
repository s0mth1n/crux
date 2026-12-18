#!/usr/bin/env bash
# Builds one arm file per source pack from its upstream skills (frontmatter stripped). Output is gitignored:
# upstream text is fetched for local measurement only, never redistributed here. Uses shallow git clones (no API limits).
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p vendor/_src
clone() { [ -d "vendor/_src/$1" ] || git clone -q --depth 1 "https://github.com/$2.git" "vendor/_src/$1"; }
clone ponytail DietrichGebert/ponytail
clone superpowers obra/superpowers
clone mattpocock mattpocock/skills
clone cursor-plugins cursor/plugins
clone pstack backnotprop/pstack
clone gstack garrytan/gstack

strip() { awk 'BEGIN{fm=0} NR==1&&/^---$/{fm=1;next} fm&&/^---$/{fm=0;next} !fm{print}' "$1"; }
build() { # build <armname> <srcdir> <path>...
  local arm=$1 src=vendor/_src/$2; shift 2
  : > "vendor/$arm.md"
  for p in "$@"; do
    if [ ! -f "$src/$p" ]; then echo "MISSING $src/$p" >&2; continue; fi
    printf '## %s\n\n' "$p" >> "vendor/$arm.md"; strip "$src/$p" >> "vendor/$arm.md"; printf '\n\n' >> "vendor/$arm.md"
  done
  printf '%-22s %6s words\n' "$arm" "$(wc -w < "vendor/$arm.md")"
}
build ponytail ponytail AGENTS.md skills/ponytail-review/SKILL.md
build superpowers superpowers skills/verification-before-completion/SKILL.md skills/systematic-debugging/SKILL.md skills/test-driven-development/SKILL.md skills/requesting-code-review/SKILL.md skills/receiving-code-review/SKILL.md
build mattpocock mattpocock skills/engineering/diagnosing-bugs/SKILL.md skills/engineering/tdd/SKILL.md skills/engineering/code-review/SKILL.md skills/engineering/codebase-design/SKILL.md skills/engineering/improve-codebase-architecture/SKILL.md
build thermos cursor-plugins thermos/skills/thermos/SKILL.md thermos/skills/thermo-nuclear-review/SKILL.md thermos/skills/thermo-nuclear-code-quality-review/SKILL.md
build pstack pstack skills/blast-radius/SKILL.md skills/principle-subtract-before-you-add/SKILL.md skills/principle-attack-the-premise/SKILL.md skills/principle-prove-it-works/SKILL.md skills/tdd/SKILL.md skills/principle-fix-root-causes/SKILL.md skills/principle-migrate-callers-then-delete-legacy-apis/SKILL.md skills/principle-minimize-reader-load/SKILL.md skills/architect/SKILL.md skills/correct/SKILL.md skills/principle-explain-the-number/SKILL.md skills/principle-test-behavior-not-implementation/SKILL.md
build pstack-extra pstack skills/principle-boundary-discipline/SKILL.md skills/principle-encode-lessons-in-structure/SKILL.md skills/principle-exhaust-the-design-space/SKILL.md skills/figure-it-out/SKILL.md
# gstack: only the portable instructions block of its review checklist (the rest is tied to its own tooling).
{ printf '## gstack review/checklist.md (instructions)\n\n'; sed -n '/^## Instructions/,/^## Review Categories/p' vendor/_src/gstack/review/checklist.md | sed '$d'; } > vendor/gstack.md
printf '%-22s %6s words\n' gstack "$(wc -w < vendor/gstack.md)"
