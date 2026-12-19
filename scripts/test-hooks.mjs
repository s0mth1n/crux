// Tests for the Claude hooks and the generated agy rule. Exits non-zero on the first failure.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { coreBody, ruleText } from './sync.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
let bad = 0;
const check = (name, ok) => { if (!ok) { bad++; console.error('FAIL ' + name); } };

// agy rule is generated from the core skill and must not drift.
check('rules/crux.md matches skills/crux/SKILL.md (run: node scripts/sync.mjs)', readFileSync(join(root, 'rules/crux.md'), 'utf8') === ruleText());

// session-start prints exactly the core body and exits 0; with no skill file it prints nothing and still exits 0.
const ss = spawnSync('sh', [join(root, 'claude-hooks/session-start.sh')], { encoding: 'utf8', env: { ...process.env, CRUX_CORE: '1', CLAUDE_PLUGIN_ROOT: root } });
check('session-start exits 0', ss.status === 0);
check('session-start prints the core body', ss.stdout.trim() === coreBody().trim());
const none = spawnSync('sh', [join(root, 'claude-hooks/session-start.sh')], { encoding: 'utf8', env: { ...process.env, CRUX_CORE: '1', CLAUDE_PLUGIN_ROOT: '/nonexistent' } });
check('session-start without the skill file is silent and exits 0', none.status === 0 && none.stdout === '');
const off = spawnSync('sh', [join(root, 'claude-hooks/session-start.sh')], { encoding: 'utf8', env: { ...process.env, CRUX_CORE: '', CLAUDE_PLUGIN_ROOT: root } });
check('session-start is silent unless CRUX_CORE=1', off.status === 0 && off.stdout === '');

// guard: [command, shouldAsk]
const CASES = [
  ['git push --force origin main', true], ['git push -f', true], ['git push --force-with-lease', true], ['git push origin feature', false],
  ['git reset --hard HEAD~1', true], ['git reset --soft HEAD~1', false], ['git clean -fd', true], ['git clean -n', false],
  ['git checkout .', true], ['git checkout main', false], ['git branch -D old', true], ['git branch -d old', false],
  ['rm -rf /', true], ['sudo rm -rf /', true], ['rm -rf ~', true], ['cd x && rm -fr *', true], ['rm -r .', true],
  ['rm -rf build', false], ['rm -rf ./node_modules', false], ['rm file.txt', false], ['echo rm -rf /', false],
  ['psql -c "DROP TABLE users"', true], ['select * from t', false], ['mkfs.ext4 /dev/sda1', true], ['dd if=a of=/dev/sda', true],
  ['ls -la', false], ['git commit -m "update"', false], ['git status', false],
];
for (const [cmd, want] of CASES) {
  const r = spawnSync('node', [join(root, 'claude-hooks/guard.mjs')], { input: JSON.stringify({ tool_input: { command: cmd } }), encoding: 'utf8' });
  const asked = r.status === 0 && r.stdout.includes('"permissionDecision":"ask"');
  check(`guard ${want ? 'asks' : 'allows'}: ${cmd}`, asked === want && r.status === 0);
}
for (const input of ['', '{bad', '{"tool_input":{}}', '{"tool_input":{"command":5}}']) {
  const r = spawnSync('node', [join(root, 'claude-hooks/guard.mjs')], { input, encoding: 'utf8' });
  check(`guard has no opinion on malformed input ${JSON.stringify(input)}`, r.status === 0 && r.stdout === '');
}
console.log(bad ? `${bad} hook test(s) failed` : `hook tests ok (${CASES.length + 8} checks)`);
process.exit(bad ? 1 : 0);
