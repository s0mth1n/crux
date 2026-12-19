---
name: spec
description: "Turn an idea or a conversation into a spec with acceptance criteria. Use only when asked to write a spec or requirements."
disable-model-invocation: true
---

# spec

1. Read what exists first: the request, the discussion so far, the code it touches. Ask only what the code and the conversation cannot answer, in one numbered round, each question with your suggested default.
2. Write the spec: the problem and who has it, the goal, what is out of scope, the behavior as concrete examples (input and expected result), edge cases, and constraints.
3. Give each requirement an acceptance check someone could run or read off: a command, a test case or an observable result. A requirement with no check is a wish; rewrite it or cut it.
4. List open questions and assumptions separately, with a default for each.
5. If the work is larger than one session, split it into slices that each deliver something checkable and can be built in order.
6. Have a fresh reader with no access to you list only questions where a wrong guess changes the result; answer them in the spec.

Keep it short enough to read in a few minutes. Do not start building until the user accepts the spec.
