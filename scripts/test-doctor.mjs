// Tests for scripts/doctor.mjs against a fake `claude` (a Node script printing canned output) and a temp HOME.
// Run: node scripts/test-doctor.mjs
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync, mkdirSync, copyFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const version = JSON.parse(readFileSync(join(root, '.claude-plugin/plugin.json'), 'utf8')).version;
let bad = 0, checks = 0;
const check = (name, ok, out) => { checks++; if (!ok) { bad++; console.error('FAIL ' + name + (out ? '\n' + out : '')); } };

const tmp = mkdtempSync(join(tmpdir(), 'crux-doctor-'));
const fake = join(tmp, 'fake-claude.mjs'), project = join(tmp, 'project');
mkdirSync(project);
writeFileSync(fake, `const a = process.argv.slice(2).join(' ');
if (a === '--version') console.log((process.env.FAKE_CLAUDE_VERSION || '2.1.353') + ' (Claude Code)');
else if (a === 'plugin list --json') console.log(process.env.FAKE_CLAUDE_PLUGINS || '[]');
else process.exit(2);
`);

const entry = (over = {}) => JSON.stringify([{ id: 'crux@s0mth1n-plugins', version, scope: 'user', enabled: true, installPath: root, ...over }]);
const { CRUX_CORE: _c, CLAUDE_CONFIG_DIR: _d, CLAUDE_PLUGIN_ROOT: _r, ...base } = process.env;
const doctor = (name, env = {}) => {
  const home = join(tmp, name);
  mkdirSync(join(home, '.claude'), { recursive: true });
  const run = () => {
    const r = spawnSync(process.execPath, [join(root, 'scripts/doctor.mjs')], { cwd: project, encoding: 'utf8', env: { ...base, CRUX_DOCTOR_HOME: home, CRUX_DOCTOR_CLAUDE: fake, FAKE_CLAUDE_PLUGINS: entry(), ...env } });
    const lines = r.stdout.split('\n');
    return { ...r, out: r.stdout + r.stderr, has: (level, re) => lines.some(l => l.startsWith(level) && re.test(l)), levels: lines.map(l => l.split(/\s/)[0]) };
  };
  return { home, run };
};

{
  const r = doctor('healthy').run();
  check('doctor: a healthy setup exits 0 with only ok lines', r.status === 0 && !r.levels.some(l => ['warn', 'fail', 'info'].includes(l)) && r.has('ok', /crux@s0mth1n-plugins .* enabled/), r.out);
  check('doctor: checks both hooks', r.has('ok', /session-start hook/) && r.has('ok', /guard hook/), r.out);
}
{
  const d = doctor('dupes');
  mkdirSync(join(d.home, '.claude/skills/review'), { recursive: true });
  copyFileSync(join(root, 'skills/review/SKILL.md'), join(d.home, '.claude/skills/review/SKILL.md'));
  const r = d.run();
  check('doctor: skills also copied into ~/.claude/skills warn but do not fail', r.status === 0 && r.has('warn', /copied into .*\(review\)/), r.out);
}
{
  const r = doctor('nocrux', { FAKE_CLAUDE_PLUGINS: '[]' }).run();
  check('doctor: crux not installed fails', r.status === 1 && r.has('fail', /not installed/), r.out);
  const off = doctor('disabled', { FAKE_CLAUDE_PLUGINS: entry({ enabled: false }) }).run();
  check('doctor: crux disabled fails', off.status === 1 && off.has('fail', /disabled/), off.out);
  const old = doctor('old', { FAKE_CLAUDE_VERSION: '2.1.100' }).run();
  check('doctor: Claude Code older than 2.1.139 fails', old.status === 1 && old.has('fail', /older than 2\.1\.139/), old.out);
  const drift = doctor('drift', { FAKE_CLAUDE_PLUGINS: entry({ version: '0.0.1' }) }).run();
  check('doctor: an installed version other than this copy warns', drift.status === 0 && drift.has('warn', /installed crux is 0\.0\.1/), drift.out);
}
{
  const d = doctor('coreoff');
  writeFileSync(join(d.home, '.claude/settings.json'), JSON.stringify({ env: { CRUX_CORE: '0' } }));
  const r = d.run();
  check('doctor: CRUX_CORE=0 in settings is info, not a failure', r.status === 0 && r.has('info', /core is switched off/), r.out);
  const sh = doctor('coreoff-env', { CRUX_CORE: '0' }).run();
  check('doctor: CRUX_CORE=0 in the shell is info', sh.status === 0 && sh.has('info', /in this shell/), sh.out);
}
{
  const r = doctor('noclaude', { CRUX_DOCTOR_CLAUDE: join(tmp, 'no-such-claude') }).run();
  check('doctor: missing claude warns, skips plugin checks and still tests the hooks', r.status === 0 && r.has('warn', /Claude Code not found/) && r.has('ok', /guard hook \(this checkout\)/), r.out);
}

rmSync(tmp, { recursive: true, force: true });
console.log(bad ? `${bad} doctor test(s) failed` : `doctor tests ok (${checks} checks)`);
process.exit(bad ? 1 : 0);
