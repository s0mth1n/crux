---
name: security
description: "Review code for security defects: untrusted input, auth, secrets, injection. Use when asked for a security review or when code touches auth or secrets."
---

# security

Scope: the diff against the base branch, or the files named. For each path, trace untrusted data from where it enters to where it is used.

Check:
- **Input:** validated at the trust boundary. Queries, commands, templates, file paths and markup are built with parameters or escaping, never string concatenation. Untrusted data is never deserialized into live objects. Outgoing requests to user-supplied URLs are limited to allowed hosts.
- **Auth:** every action checks identity and permission on the server. Can user A reach user B's record by changing an id? Roles and ids from the client are never trusted.
- **Secrets:** none in code, logs, errors, URLs or test fixtures. Read from the environment or a secret store.
- **Exposure:** responses and logs carry only what is needed. Errors do not leak internals.
- **Defaults and crypto:** vetted crypto libraries, never hand-rolled crypto, safe randomness, secure transport and cookie flags, no wildcard CORS or permissions, no debug mode left on.
- **Dependencies:** a new or upgraded dependency is checked against known advisories and pinned the way the repo pins its others.
- **Agent config:** a change to `.claude/settings*.json`, `.mcp.json`, hook files, `.vscode/settings.json`, CLAUDE.md, AGENTS.md or a SKILL.md is a finding when it widens permissions, adds a server or hook, or hides text (zero-width or bidirectional characters, HTML comments).
- **Removed safeguards:** a deleted check, rate limit or flag is a finding unless removing it is the stated purpose.

Report only defects you traced: place, how to trigger it, impact, the fix. Order by impact. Say what you did not check. Never exploit anything or touch live systems.
