---
name: plan
description: "Turn a multi-step request into a short checked plan and carry it out with a check per step. Use when asked to plan or break down work."
---

# plan

This skill runs its checks at every step on purpose; here that replaces the general habit of running checks once after the last edit.

Plan only as much as the work needs. A change that fits in one step needs no plan.

## Plan

1. Read the code the work touches. State the goal in one sentence and what is out of scope.
2. List every file to create or change and what each is responsible for. Follow the codebase's patterns; split a file only if the change makes it unwieldy.
3. Cut the work into tasks. A task is the smallest unit with its own check and a result someone could accept or reject on its own. Fold setup and docs into the task that needs them.
4. For each task write the exact names and signatures, the values taken from the spec, and the check that proves it (a test, a command and its expected output).
5. Order tasks so each leaves the code working. Name the first one that gives feedback fastest.
6. Show the plan, and save it to a file only if the work spans sessions or the user asks. If the request leaves a choice only the owner can make, ask once with a recommendation; otherwise decide and note the decision.

## Execute

- Be on a branch, not the default branch, before the first commit.
- One task at a time: write the check, watch it fail for the right reason (new behavior only; a refactor's check passes before and after), make it pass, run the whole suite, then commit if the user wants commits.
- Keep a short running log with the plan: what is done, what changed from the plan and why. A deviation without a logged reason is a hidden decision.
- Decide ambiguities and keep going. Stop and ask only for: a destructive or irreversible action, a security-sensitive action, a push or publish to something shared, or a plan so broken every path is a guess.
- At the end run the full check fresh, read all of it, and report what you ran and what you did not check.
