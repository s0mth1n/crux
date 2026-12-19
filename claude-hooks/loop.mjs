#!/usr/bin/env node
// PostToolUseFailure hook for Bash. When the same error comes back three times in a session, whatever the command,
// add one short note asking the agent to change approach. The key is the error's signature: its first error-looking line
// with paths, hex ids and numbers normalized, so a retry with one changed flag still counts. With no error text, the command is the key.
// Rule-based: no model calls, nothing blocked, always exit 0. Idea from microsoft/TokenEconomizer's failure-loop guard (MIT); own code.
import { readFileSync, writeFileSync, existsSync, renameSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const THRESHOLD = 3, MAX_KEYS = 200; // a long session keeps only its most recent failure signatures
const norm = s => String(s ?? '')
  .replace(/(?:[A-Za-z]:)?(?:[\w.~-]*[\/\\])+[\w.-]*/g, '<path>') // /tmp/x.js, ./a/b, C:\x, src/a.ts
  .replace(/\b0x[0-9a-f]+\b|\b(?=[0-9a-f]*\d)(?=[0-9a-f]*[a-f])[0-9a-f]{7,}\b/gi, '<hex>') // 0xdeadbeef, commit and object ids
  .replace(/\d+/g, '#').replace(/\s+/g, ' ').trim().slice(0, 200);
const ERRORISH = /error|fail|fatal|exception|panic|traceback|denied|refused|not found|no such|cannot|can't|unable|invalid|missing|undefined/i;
// The first line that reads like an error, else the first non-empty line; "Exit code N" says nothing about which error it was.
const errorLine = text => { const lines = String(text ?? '').split('\n').map(l => l.trim()).filter(l => l && !/^Exit code/.test(l)); return lines.find(l => ERRORISH.test(l)) ?? lines[0] ?? ''; };

try {
  const input = JSON.parse(readFileSync(0, 'utf8'));
  if (input.hook_event_name !== 'PostToolUseFailure' || input.tool_name !== 'Bash' || input.is_interrupt) process.exit(0);
  const err = norm(errorLine(input.error)), cmd = norm(input.tool_input?.command);
  if (!(err || cmd) || !input.session_id) process.exit(0);
  const sig = err ? `e:${err}` : `c:${cmd}`;
  const file = join(tmpdir(), `crux-loop-${String(input.session_id).replace(/[^\w-]/g, '')}.json`);
  // A torn or corrupt file starts over; letting the parse throw left it in place and switched the nudge off for the session.
  let state = {}; try { const o = existsSync(file) && JSON.parse(readFileSync(file, 'utf8')); if (o && typeof o === 'object' && !Array.isArray(o)) state = o; } catch { /* start over */ }
  const n = (state[sig] || 0) + 1;
  delete state[sig]; state[sig] = n; // re-insert so key order is least recently failed first
  const keys = Object.keys(state); for (const k of keys.slice(0, Math.max(0, keys.length - MAX_KEYS))) delete state[k];
  const tmp = `${file}.${process.pid}.tmp`; writeFileSync(tmp, JSON.stringify(state)); renameSync(tmp, file); // parallel failures never read half a file
  if (n === THRESHOLD) {
    const note = `crux: Bash has failed ${THRESHOLD} times with the same error. Stop retrying small variations of the same thing. Re-read the error, check what you assumed, and try a different approach, or say what is blocking you.`;
    process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PostToolUseFailure', additionalContext: note } }));
  }
} catch { /* never disturb a session */ }
process.exit(0);
