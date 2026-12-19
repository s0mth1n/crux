#!/usr/bin/env node
// crux doctor: checks why crux might not be working in Claude Code. Reads only; changes nothing. No dependencies.
// Run from anywhere:  node <path-to-crux>/scripts/doctor.mjs
// Installed copy:     node ~/.claude/plugins/cache/s0mth1n-plugins/crux/*/scripts/doctor.mjs
// Prints one line per check (ok, info, warn, fail) with a fix, and exits 1 if any check failed.
//
// For tests: CRUX_DOCTOR_CLAUDE picks the claude binary (a .js/.mjs file runs with this node),
// CRUX_DOCTOR_HOME picks the home directory whose ~/.claude is read; claude is started with HOME set to it.
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const MIN_NODE = 18, MIN_CLAUDE = [2, 1, 139]; // exec-form hooks ("command" + "args") need 2.1.139
const self = join(dirname(fileURLToPath(import.meta.url)), '..');
const win = process.platform === 'win32';
const home = process.env.CRUX_DOCTOR_HOME || homedir();
const configDir = process.env.CRUX_DOCTOR_HOME ? join(home, '.claude') : process.env.CLAUDE_CONFIG_DIR || join(home, '.claude');
const tilde = p => (p.startsWith(home) ? '~' + p.slice(home.length) : p);

let fails = 0;
const say = (level, msg, fix) => {
  if (level === 'fail') fails++;
  console.log(`${level.padEnd(4)}  ${msg}${fix ? `\n      fix: ${fix}` : ''}`);
};
const readJson = p => { try { return { value: JSON.parse(readFileSync(p, 'utf8')) }; } catch (e) { return { error: e.code === 'ENOENT' ? null : e.message }; } };
const semver = s => (String(s).match(/(\d+)\.(\d+)\.(\d+)/) || []).slice(1, 4).map(Number);
const older = (a, b) => { for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] < b[i]; return false; };
const coreOf = root => readFileSync(join(root, 'skills/crux/SKILL.md'), 'utf8').replace(/\r\n/g, '\n').split(/^---\n[\s\S]*?\n---\n/m).pop().trim();
const skillNames = root => { try { return readdirSync(join(root, 'skills')).filter(d => existsSync(join(root, 'skills', d, 'SKILL.md'))); } catch { return []; } };

// --- Node: the hooks run as `node <script>`, so the node on PATH is the one that matters.
const nodeRun = spawnSync('node', ['--version'], { encoding: 'utf8', timeout: 15000 });
const nodeOnPath = !nodeRun.error && nodeRun.status === 0;
const hookNode = nodeOnPath ? 'node' : process.execPath;
if (!nodeOnPath) say('fail', '`node` is not on PATH; Claude Code cannot start the crux hooks', 'install Node 18 or later (nodejs.org) and make sure `node --version` works in the shell Claude Code starts from');
else {
  const v = nodeRun.stdout.trim();
  if (semver(v)[0] < MIN_NODE) say('fail', `node on PATH is ${v}; the hooks need ${MIN_NODE} or later`, `install Node ${MIN_NODE}+ and put it first on PATH`);
  else say('ok', `node on PATH is ${v}`);
}

// --- Claude Code
const claudeBin = process.env.CRUX_DOCTOR_CLAUDE || 'claude';
const claudeEnv = { ...process.env, ...(process.env.CRUX_DOCTOR_HOME ? { HOME: home, USERPROFILE: home } : {}) };
const claude = args => {
  const script = /\.[cm]?js$/.test(claudeBin);
  const [cmd, argv, shell] = script ? [process.execPath, [claudeBin, ...args], false] : [claudeBin, win ? args.map(a => `"${a}"`) : args, win]; // npm's claude.cmd shim needs a shell on Windows
  return spawnSync(cmd, argv, { encoding: 'utf8', env: claudeEnv, timeout: 60000, shell, stdio: ['ignore', 'pipe', 'pipe'] });
};
const ver = claude(['--version']);
const haveClaude = !ver.error && ver.status === 0;
let entry = null;
if (!haveClaude) say('warn', `Claude Code not found (\`${claudeBin} --version\` did not run); skipping the plugin checks`, 'install Claude Code (npm install -g @anthropic-ai/claude-code) or put `claude` on PATH, then run the doctor again');
else {
  const v = semver(ver.stdout);
  if (v.length < 3) say('warn', `could not read the Claude Code version from "${ver.stdout.trim()}"`);
  else if (older(v, MIN_CLAUDE)) say('fail', `Claude Code ${v.join('.')} is older than ${MIN_CLAUDE.join('.')}, which the crux hooks need`, 'claude update');
  else say('ok', `Claude Code ${v.join('.')}`);

  // --- crux installed and enabled
  const list = claude(['plugin', 'list', '--json']);
  let plugins = null;
  try { plugins = JSON.parse(list.stdout); } catch { /* reported below */ }
  if (list.status !== 0 || !Array.isArray(plugins)) say('warn', 'could not read `claude plugin list --json`; skipping the install checks', 'run `claude plugin list` yourself and look for crux');
  else {
    const cruxes = plugins.filter(p => /^crux@/.test(p.id ?? ''));
    entry = cruxes.find(p => p.enabled) ?? cruxes[0] ?? null;
    if (!entry) say('fail', 'crux is not installed in Claude Code', 'in Claude Code run `/plugin marketplace add s0mth1n/crux` then `/plugin install crux@s0mth1n-plugins`');
    else {
      const where = entry.installPath ? tilde(entry.installPath) : 'no install path';
      if (!entry.enabled) say('fail', `${entry.id} ${entry.version} is installed but disabled`, `claude plugin enable ${entry.id}`);
      else say('ok', `${entry.id} ${entry.version} enabled (${entry.scope ?? 'user'} scope) at ${where}`);
      if (!entry.installPath || !existsSync(join(entry.installPath, 'claude-hooks', 'hooks.json'))) {
        say('fail', `the installed copy is missing or incomplete (${where})`, `claude plugin uninstall ${entry.id} && claude plugin install ${entry.id}`);
        entry = { ...entry, installPath: null };
      }
      const mine = readJson(join(self, '.claude-plugin/plugin.json')).value?.version;
      if (mine && entry.version && mine !== entry.version) say('warn', `installed crux is ${entry.version}, but this copy of the doctor is from crux ${mine}`, `to get the newer one: claude plugin marketplace update && claude plugin update ${entry.id}, then restart Claude Code`);
    }
  }
}

// --- settings: CRUX_CORE switch, hooks switched off
const settingsFiles = [join(configDir, 'settings.json'), join(process.cwd(), '.claude', 'settings.json'), join(process.cwd(), '.claude', 'settings.local.json')];
const coreOff = [];
if (process.env.CRUX_CORE === '0') coreOff.push('CRUX_CORE=0 in this shell');
for (const f of [...new Set(settingsFiles)]) {
  const { value, error } = readJson(f);
  if (error) { say('warn', `${tilde(f)} is not valid JSON (${error}); Claude Code may ignore it`, 'fix the JSON syntax in that file'); continue; }
  if (!value) continue;
  if (String(value.env?.CRUX_CORE) === '0') coreOff.push(`"CRUX_CORE": "0" in ${tilde(f)}`);
  if (value.disableAllHooks === true) say('warn', `${tilde(f)} sets "disableAllHooks": true, so no crux hook runs`, 'remove that line if you want the core, guard and loop nudge');
}
if (coreOff.length) say('info', `the core is switched off (${coreOff.join('; ')}); skills and the other hooks still work`, 'remove CRUX_CORE=0 to turn the core back on');
else say('ok', 'the core is on (CRUX_CORE is not 0)');

// --- the same skills copied into ~/.claude/skills (README: install each agent one way only)
const names = skillNames(entry?.installPath || self);
const copies = names.filter(n => existsSync(join(configDir, 'skills', n, 'SKILL.md')));
if (copies.length && entry?.enabled) say('warn', `${copies.length} crux skill(s) are also copied into ${tilde(join(configDir, 'skills'))} (${copies.join(', ')}), so they load twice`, `delete those folders from ${tilde(join(configDir, 'skills'))} and keep the plugin, or uninstall the plugin and keep the copies`);
else if (copies.length) say('info', `${copies.length} crux skill folder(s) copied into ${tilde(join(configDir, 'skills'))} (${copies.join(', ')})`);
else say('ok', `no duplicate crux skills in ${tilde(join(configDir, 'skills'))}`);

// --- the hooks themselves, from the installed copy (or this checkout when nothing is installed)
const target = entry?.installPath || self;
const label = entry?.installPath ? 'installed copy' : 'this checkout';
const { CRUX_CORE: _c, CLAUDE_PLUGIN_ROOT: _r, ...hookEnv } = process.env;
const hook = (script, input) => spawnSync(hookNode, [join(target, 'claude-hooks', script)], { input, encoding: 'utf8', timeout: 15000, env: { ...hookEnv, CLAUDE_PLUGIN_ROOT: target } });
try {
  const ss = hook('session-start.mjs', '');
  if (ss.status === 0 && ss.stdout.trim() && ss.stdout.replace(/\r\n/g, '\n').trim() === coreOf(target)) say('ok', `session-start hook (${label}) prints the core`);
  else say('fail', `session-start hook (${label}) did not print the core (exit ${ss.status}${ss.error ? `, ${ss.error.code}` : ''})`, `reinstall crux; if it persists, run: node "${join(target, 'claude-hooks', 'session-start.mjs')}"`);
} catch (e) { say('fail', `session-start hook (${label}) could not be checked: ${e.message}`, 'reinstall crux'); }
const guard = command => hook('guard.mjs', JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command } }));
const hard = guard('git reset --hard'), plain = guard('ls');
let decision = null;
try { decision = JSON.parse(hard.stdout).hookSpecificOutput.permissionDecision; } catch { /* reported below */ }
if (decision === 'ask' && plain.status === 0 && plain.stdout === '') say('ok', `guard hook (${label}) asks before \`git reset --hard\` and lets \`ls\` through`);
else say('fail', `guard hook (${label}) misbehaves: \`git reset --hard\` gave ${decision ?? 'no decision'}, \`ls\` gave ${plain.stdout ? 'output' : 'nothing'} (exit ${plain.status})`, 'reinstall crux; if it persists, open an issue at https://github.com/s0mth1n/crux/issues with this output');

console.log(fails ? `\n${fails} check(s) failed` : '\nno failures');
process.exitCode = fails ? 1 : 0;
