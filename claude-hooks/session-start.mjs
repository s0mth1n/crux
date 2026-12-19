#!/usr/bin/env node
// SessionStart hook: prints the crux core (the body of skills/crux/SKILL.md) into the session context.
// On by default. Set CRUX_CORE=0 (for example in the "env" block of Claude settings) to turn it off.
// Never fails a session: any problem means no output and exit 0.
//
// hooks.json runs all three hooks in exec form ("command": "node", "args": [script]), so no shell is involved
// and the same entry works on Linux, macOS and Windows (with or without Git Bash). If node is not on PATH the
// hook cannot start; Claude Code treats that as a non-blocking error (a "hook failed" notice, the session and
// the tool call go ahead), so a missing node never stops work. onFailure is left unset on purpose: "block"
// would turn a missing node into a blocked Bash call, and the field needs Claude Code 2.1.295 or later.
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

try {
  if ((process.env.CRUX_CORE || '1') !== '0') {
    const root = process.env.CLAUDE_PLUGIN_ROOT || join(dirname(fileURLToPath(import.meta.url)), '..');
    const lines = readFileSync(join(root, 'skills', 'crux', 'SKILL.md'), 'utf8').split(/\r?\n/);
    let fences = 0; const body = [];
    for (const line of lines) { if (fences >= 2) body.push(line); else if (line === '---') fences++; }
    if (fences >= 2) process.stdout.write(body.join('\n'));
  }
} catch { /* never disturb a session */ }
// exitCode, not process.exit(): stdout to a pipe is asynchronous on macOS, and exiting early could cut the text.
process.exitCode = 0;
