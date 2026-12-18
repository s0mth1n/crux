---
name: crux-guard
description: "Safety rules for destructive or shared-state actions: force pushes, hard resets, deleting files or branches, dropping data, publishing. Use when about to run such a command, or when asked to be careful, work safely or protect paths."
---

# crux-guard

Before any command that destroys work or changes shared state, stop and check it. This is a habit, not a hook: it works in any agent.

## Needs the user's explicit go-ahead

- `git push` of any kind, force pushes above all; `git reset --hard`; `git clean -f`; `git branch -D`; `git checkout .` or `git restore .` over uncommitted work; rewriting published history.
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

The default branch, anything outside the working folder, dotfiles and credentials, and any path the user names as frozen. Do not edit these; ask first.

If a command is blocked or refused, do not look for a way around it. Explain what you wanted to do and ask.
