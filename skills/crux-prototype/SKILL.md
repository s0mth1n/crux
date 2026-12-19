---
name: crux-prototype
description: "Build throwaway code to answer one design question before committing to it. Use only when asked to prototype or spike."
disable-model-invocation: true
---

# crux-prototype

1. State the single question the prototype answers (does this model of state behave right; how should this look). If two questions are tangled, pick one.
2. Make it obviously throwaway: named and placed so nobody mistakes it for production, no persistence unless persistence is the question, no tests, no error handling beyond what lets it run.
3. Make it trivial to run: one command or one file to open.
4. After every action, show the full relevant state so the answer can be seen, not inferred.
5. When the question is answered, write the verdict and the reason in one place the team will read (the issue, the commit message). Move only the validated decision into the real code. Remove the prototype or park it on a branch outside the main line.
