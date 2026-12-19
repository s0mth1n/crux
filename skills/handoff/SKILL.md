---
name: handoff
description: "Write a handoff note so a fresh session can continue, or resume from one. Use when ending a session or running out of context."
---

# handoff

**Write.** Save the note outside the repo (the OS temp directory) unless the user names a place, and end by giving the user its full path; the next session cannot find it otherwise. Open with the date and time and state that everything was true then: the next session must check branches, PRs and files before acting. Include the goal; the state (done, in progress, not started); decisions and why (replace superseded ones); approaches dropped and why, so none is retried; the exact next step; the commands that matter; open questions. Point to plans, specs, issues, commits and diffs by path, URL or hash instead of copying them. Redact keys, passwords and personal data. If the user says what the next session will focus on, shape the note for that.

**Resume.** Read the note, check each claim against the repo (status, log, open PRs), correct what has gone stale, then start at the named next step.
