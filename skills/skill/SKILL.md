---
name: skill
description: "Write or fix an agent skill so it triggers and stays small. Use only when asked to create or edit a skill."
disable-model-invocation: true
---

# skill

- See the failure first: run the task without the skill and note exactly what goes wrong. Write only what fixes that.
- Frontmatter: the name equals the folder name. The description says what the skill does and when to use it, key use case first, in about 30 words, using words a user would say. It is always in context; the body loads only on use.
- Body: imperative steps and the non-obvious rules, stated as the behavior you want, not bans. Fit the wording to the failure: rule broken, a short prohibition; wrong shape, describe the output; something missing, a required slot. Avoid "unless" exceptions. No story, no tutorial, nothing the model already knows. Aim for under 300 words; move bulk to a reference file the body names and that is read only when needed.
- Before adding a line, try a tool or check, then an edit to the line already covering it; record the size before and after. Trimming a CLAUDE.md or AGENTS.md: cut what the repo shows, move procedures into skills.
- Stay portable: do not name one tool's functions (say "search the files", "ask the user"), and keep paths relative.
- Test it: a natural prompt should trigger it and the result should beat the run without it. If not, fix the description first, then the body. Delete any rule that changed nothing.
