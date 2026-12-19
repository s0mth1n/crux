---
name: crux-orient
description: "Map an unfamiliar codebase before changing it: structure, conventions, how to build and test. Use when starting in a project you have not seen."
---

# crux-orient

Read, do not change. Search for names instead of reading everything.

1. Read the top-level docs, manifest and config: what the project is, how to build, run and test it. Run the tests once and note the baseline.
2. Map it: what each top-level folder does, the entry points, the main data flow, where state lives, which outside services it calls.
3. Learn the conventions from two or three similar existing files: naming, error handling, layout, test style. Your changes will follow them.
4. Look for what already exists before planning to write it: helpers, shared modules, existing patterns for the thing you need.
5. Note the surprises: generated or vendored code, dead areas, unusual tooling, tests that already fail.

Report in under 150 words: purpose, layout, how to run and test, conventions, risks, open questions.

Keep what you learn the hard way. When a command only worked after a non-obvious spelling, an environment variable, a build step or a different working directory, add one line for it to the project's agent notes file (create a short one if none exists), so the next session does not rediscover it. Write only facts you saw work, and delete a line when it stops being true.
