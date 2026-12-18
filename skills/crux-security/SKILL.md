---
name: crux-security
description: "Review code for security defects: untrusted input, auth, secrets, injection, data exposure, unsafe defaults. Use when asked for a security review or audit, or when a change touches auth, input handling, secrets or permissions."
---

# crux-security

Scope: the diff against the base branch, or the files named. For each path, trace untrusted data from where it enters to where it is used.

Check:
- **Input:** validated at the trust boundary. Queries, commands, templates, file paths and markup are built with parameters or escaping, never string concatenation. Untrusted data is never deserialized into live objects.
- **Auth:** every action checks identity and permission on the server. Can user A reach user B's record by changing an id? Roles and ids from the client are never trusted.
- **Secrets:** none in code, logs, errors, URLs or test fixtures. Read from the environment or a secret store.
- **Exposure:** responses and logs carry only what is needed. Errors do not leak internals.
- **Defaults and crypto:** standard libraries only, safe randomness, secure transport and cookie flags, no wildcard CORS or permissions, no debug mode left on.
- **Removed safeguards:** a deleted check, rate limit or flag is a finding unless removing it is the stated purpose.

Report only defects you traced: place, how to trigger it, impact, the fix. Order by impact. Say what you did not check. Never exploit anything or touch live systems.
