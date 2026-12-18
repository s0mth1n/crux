---
name: crux-unslop
description: "Remove AI slop from code or prose: narrating comments, padded docs, dead code, needless wrappers and options, filler words, chatbot phrases. Use when asked to clean up, deslop, unslop, tighten or de-AI a diff, file or text. Behavior and meaning stay."
---

# crux-unslop

Cut what adds no information. Keep what carries behavior, meaning or a reason.

## Code

Scope: the diff against the base branch (default `main`) plus the working tree, or the files named. Touch only lines this change introduced unless told otherwise. Match the file's existing style.

Remove:
- Comments that restate the code ("increment i", "return the result"). Keep a comment that gives a reason, a constraint, a ticket or a known limit, in one line.
- Doc comments that repeat the name and signature. Keep what the signature cannot say: units, ranges, side effects, errors.
- Dead code: unused imports, constants, functions, parameters, options, branches. Search for callers before removing anything public.
- Wrappers and pass-through functions with one caller; helpers that only rename.
- Defensive checks and catch-all error handling in paths whose inputs are already trusted; casts or ignores added only to silence a type error (fix the type instead).
- Nesting that early returns flatten; a conditional that only returns true or false.

Never remove: validation at trust boundaries, error handling that prevents data loss, security, accessibility, anything the user asked for.

Prove behavior is unchanged: run the tests, or the code path if there are none, and read the output. Report in one to three sentences what you removed and what you kept on purpose.

## Prose

For docs, READMEs, commit and PR text, replies.
- State the fact. Cut openers and closers ("Great question", "I hope this helps", "In conclusion"), praise, and restating the request.
- Plain words: "use", not "utilize"; "to", not "in order to". Cut "it is important to note", stacked hedges (one "may" at most) and intensifiers.
- Concrete over abstract: name the mechanism, number or file. Delete a sentence that could sit unchanged in another project's docs.
- Cut stock AI vocabulary (delve, pivotal, crucial, landscape, testament, showcase, underscore, foster), "not just X but Y", forced triples, "serves as", and trailing "-ing" clauses that add no fact.
- One idea per sentence, active voice, whole sentences.
- Sentence-case headings, no decorative emoji, no bold label that repeats its line.

Keep the meaning and the author's tone. Add no facts. If a sentence has no fact left, delete it.
