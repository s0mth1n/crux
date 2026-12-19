---
name: migrate
description: "Replace an API, type or pattern that many callers use, without breaking the build between steps. Use for renames, signature changes and deprecations."
---

# migrate

1. Find every caller first (search names, strings, config, docs, tests) and count them. The count decides the plan. For a wide repetitive edit, hand-edit one unit, then run a rerunnable script that reproduces it on the rest.
2. Few callers, no outside users: change the definition and all callers in one change, and delete the old form. Do not keep a compatibility layer nobody needs.
3. Many callers, or users you cannot edit: expand, migrate, contract. Add the new form beside the old one; move callers over in batches that each leave the build and tests green; delete the old form only when a search finds no user left.
4. Update tests to describe the new contract. Delete tests that only protected the old internals.
5. After the final step, search again for the old name in code, docs and config, and run the full suite. Report what was migrated and what was left on purpose.
