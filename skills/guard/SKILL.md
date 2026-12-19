---
name: guard
description: "Check a destructive or shared-state command before running it: hard reset, discarding work, deleting branches, files or data, force push, publishing."
---

# guard

Before any command that destroys work or changes shared state, stop and check it. This is a habit, not a hook: it works in any agent.

## Needs the user's explicit go-ahead

A request that names the action and its target is the go-ahead for it: "open a PR" covers pushing the new branch, "get CI green" covers pushing fixes to that PR's branch, "answer the review" covers replying on that PR's threads. Anything beyond that target still needs asking.

- A force push or any push to the default or a shared branch; any push the request did not name; `git reset --hard`; `git clean -f`; `git branch -D`; `git checkout .` or `git restore .` over uncommitted work; rewriting published history.
- `rm -r`, `find -delete`, `truncate`, `dd`, `mkfs`, overwriting a file you have not read.
- Dropping, truncating or migrating a database or table; deleting cloud resources; changing production config, secrets or permissions.
- Publishing a package, tag, release or deploy; merging; closing or commenting on issues and PRs in the user's name.

## Before running it

1. Say the exact command and what it will touch, in one line.
2. Look at the target: list the files, show `git status` and the diff, count the rows. Do not delete what you have not looked at.
3. Prefer the reversible version: move to a scratch folder, make a backup branch or stash, use a dry run (`-n`, `--dry-run`), delete one named path instead of a glob.
4. Never use a wildcard or variable you have not printed first; an empty variable can turn a narrow delete into a broad one.
5. Approval for one action is not approval for the next, or for a different target.

## Protected by default

Committing to the default branch; anything outside the working folder, including dotfiles and credentials in the home directory; any path the user names as frozen. Do not change these; ask first.

If a command is blocked or refused, do not look for a way around it. Explain what you wanted to do and ask.
