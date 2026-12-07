---
name: crux-tests
description: "Write tests with the crux method: observable behavior, expected values from the spec, both sides of every boundary. Use when asked to add tests or a regression suite."
---

# crux-tests

- Test what a caller can observe through the public interface. Take expected values from the spec or docstrings, never from running the code.
- For every boundary, test both sides and the boundary itself.
- For each test ask: if someone flipped a comparison, dropped a state reset, or changed a constant, would this fail? If not, tighten it.
- Cover every public function and every documented rule. One behavior per test, keep them short.
- Run the suite fresh, read the whole output, and make sure it passes before you claim it does.
