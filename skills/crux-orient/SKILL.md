---
name: crux-orient
description: "Get oriented in an unfamiliar codebase before changing it: structure, entry points, conventions, how to build and test. Use at the start of work in a project you have not seen, or when asked to explain or map one."
---

# crux-orient

Read, do not change. Search for names instead of reading everything.

1. Read the top-level docs, manifest and config: what the project is, how to build, run and test it. Run the tests once and note the baseline.
2. Map it: what each top-level folder does, the entry points, the main data flow, where state lives, which outside services it calls.
3. Learn the conventions from two or three similar existing files: naming, error handling, layout, test style. Your changes will follow them.
4. Look for what already exists before planning to write it: helpers, shared modules, existing patterns for the thing you need.
5. Note the surprises: generated or vendored code, dead areas, unusual tooling, tests that already fail.

Report in under 150 words: purpose, layout, how to run and test, conventions, risks, open questions.
