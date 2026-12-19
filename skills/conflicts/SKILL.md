---
name: conflicts
description: "Resolve merge, rebase or cherry-pick conflicts without losing either side's intent. Use when git stops on conflicts."
---

# conflicts

1. List every conflicted file and search for leftover markers.
2. For each hunk read both sides and the common base (`git show :1:<file>` is the base, `:2:` ours, `:3:` theirs; these do not touch your edits). In a rebase the sides swap: "ours" is the branch you are rebasing onto, "theirs" is your own commit. Work out what each side was trying to do.
3. Keep both intents when they can coexist. Otherwise pick the version that builds and keeps public behavior, and say why. Never take "ours" or "theirs" wholesale just to finish.
4. Lockfiles and generated files: regenerate with the tool, do not merge by hand.
5. Confirm no markers remain, then build, lint and run the tests.
6. Stage the resolved files. Continue the merge or rebase only if asked, and do not push.

Report the files resolved, the non-obvious choices and the build and test result.
