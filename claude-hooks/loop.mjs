#!/usr/bin/env node
// PostToolUseFailure hook for Bash. When the same command fails with the same error three times in a session,
// add one short note asking the agent to change approach. Rule-based: no model calls, nothing blocked, always exit 0.
// Idea from microsoft/TokenEconomizer's failure-loop guard (MIT); this version is a plain counter.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const THRESHOLD = 3;
const norm = s => String(s ?? '').replace(/\s+/g, ' ').replace(/\d+/g, '#').trim().slice(0, 200);

try {
  const input = JSON.parse(readFileSync(0, 'utf8'));
  if (input.hook_event_name !== 'PostToolUseFailure' || input.tool_name !== 'Bash' || input.is_interrupt) process.exit(0);
  const cmd = norm(input.tool_input?.command);
  const err = String(input.error ?? '').split('\n').filter(l => !/^Exit code/.test(l))[0];
  if (!cmd || !input.session_id) process.exit(0);
  const sig = `${cmd}\u0000${norm(err)}`;
  const file = join(tmpdir(), `crux-loop-${String(input.session_id).replace(/[^\w-]/g, '')}.json`);
  const state = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
  state[sig] = (state[sig] || 0) + 1;
  writeFileSync(file, JSON.stringify(state));
  if (state[sig] === THRESHOLD) {
    const note = `crux: this command has failed ${THRESHOLD} times with the same error. Stop retrying it unchanged. Re-read the error, check what you assumed, and try a different approach, or say what is blocking you.`;
    process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PostToolUseFailure', additionalContext: note } }));
  }
} catch { /* never disturb a session */ }
process.exit(0);
