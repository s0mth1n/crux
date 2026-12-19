// PreToolUse hook for Bash. Asks the user before a command that is hard to undo; allows everything else silently.
// It never blocks outright and never fails the tool call: any error means "no opinion".
import { readFileSync } from 'node:fs';

const RULES = [
  [/\bgit\s+push\b[^\n;&|]*(--force\b|--force-with-lease\b|\s-f\b|\s\+\S)/, 'a force push rewrites shared history'],
  [/\bgit\s+reset\s+--hard\b/, 'git reset --hard throws away uncommitted work'],
  [/\bgit\s+clean\b[^\n;&|]*\s-[a-z]*f/, 'git clean -f deletes untracked files for good'],
  [/\bgit\s+(checkout|restore)\s+(--\s+)?\.(\s|$)/, 'this discards every uncommitted change in the tree'],
  [/\bgit\s+branch\s+-D\b/, 'git branch -D deletes a branch even if it is unmerged'],
  [/\bgit\s+push\b[^\n;&|]*(\s--delete\b|\s-d\b|\s:\S)/, 'this deletes a branch or tag on the remote'],
  [/\bgit\s+stash\s+clear\b/, 'git stash clear drops every stash for good'],
  [cmd => dangerousRm(cmd), 'recursive delete of a root, home or whole working folder'],
  [/\b(drop|truncate)\s+(table|database|schema)\b/i, 'this destroys data'],
  [/\b(mkfs(\.\w+)?|dd\s+[^\n;&|]*of=\/dev\/)/, 'this writes to a disk device'],
  [/\bchmod\s+-R\s+[0-7]*7[0-7]*\s+\//, 'recursive world-writable permissions on a system path'],
];

// rm with a recursive flag whose target is a root, the home folder, a bare glob, the current folder,
// or a bare variable (rm -rf "$DIR"/ becomes rm -rf / when DIR is empty).
const BARE_VAR = /^\$\{?\w+\}?\/?\*?$/;
const BROAD = new Set(['/', '/*', '~', '~/', '~/*', '$HOME', '$HOME/', '$HOME/*', '*', '.', './', './*', '..']);
function dangerousRm(cmd) {
  for (const seg of cmd.split(/&&|\|\||;|\|/)) {
    const t = seg.trim().split(/\s+/);
    const i = t.findIndex(x => x === 'rm' || x.endsWith('/rm'));
    if (i < 0 || (i > 0 && t[i - 1] !== 'sudo')) continue;
    const args = t.slice(i + 1);
    const recursive = args.some(a => /^-[a-zA-Z]*[rR]/.test(a) || a === '--recursive');
    const target = a => a.replace(/["']/g, '');
    if (recursive && args.some(a => !a.startsWith('-') && (BROAD.has(target(a)) || BARE_VAR.test(target(a))))) return true;
  }
  return false;
}

try {
  const input = JSON.parse(readFileSync(0, 'utf8'));
  const cmd = String(input?.tool_input?.command ?? '');
  for (const [re, why] of RULES) {
    if (typeof re === 'function' ? re(cmd) : re.test(cmd)) {
      process.stdout.write(JSON.stringify({
        hookSpecificOutput: {
          hookEventName: 'PreToolUse',
          permissionDecision: 'ask',
          permissionDecisionReason: `crux guard: ${why}. Confirm only if the user asked for it.`,
        },
      }));
      break;
    }
  }
} catch { /* no opinion */ }
process.exit(0);
