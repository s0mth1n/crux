#!/usr/bin/env node
// Install smoke test: installs crux the way a user does, into a throwaway HOME, with no sign-in and no model call.
// Needs the `claude` CLI on PATH. Exits non-zero on the first failed step. Run: node scripts/smoke-install.mjs
//
//   claude plugin marketplace add <this repo>           (a local directory marketplace)
//   claude plugin install <plugin>@<marketplace> --json
//   claude plugin list --json                           crux is installed, enabled, and its copy is on disk
//   claude plugin details <plugin>@<marketplace>        lists every skill in skills/
//   node <installed copy>/claude-hooks/session-start.mjs prints the core
//   claude --init-only --debug-file <log>               runs SessionStart hooks and exits (documented in the
//                                                       hooks reference); the log shows crux's hook injected the core
//
// Every claude command gets its own temporary HOME, so the machine's own Claude config is never read or changed.
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync, existsSync, mkdtempSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { coreBody } from './sync.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const plugin = JSON.parse(readFileSync(join(root, '.claude-plugin/plugin.json'), 'utf8')).name;
const market = JSON.parse(readFileSync(join(root, '.claude-plugin/marketplace.json'), 'utf8')).name;
const id = `${plugin}@${market}`;
const skills = readdirSync(join(root, 'skills')).filter(d => existsSync(join(root, 'skills', d, 'SKILL.md'))).sort();
const core = coreBody().trim();

const tmp = mkdtempSync(join(tmpdir(), 'crux-smoke-'));
const home = join(tmp, 'home'), project = join(tmp, 'project'), log = join(tmp, 'debug.log');
mkdirSync(home); mkdirSync(project);

// No config dir, credentials or crux switches leak in from the caller; nothing here may reach a model.
const drop = ['CLAUDE_CONFIG_DIR', 'CLAUDE_PLUGIN_ROOT', 'CRUX_CORE', 'ANTHROPIC_API_KEY', 'ANTHROPIC_AUTH_TOKEN', 'CLAUDE_CODE_OAUTH_TOKEN'];
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !drop.includes(k)));
Object.assign(env, { HOME: home, USERPROFILE: home, XDG_CONFIG_HOME: join(home, '.config'), XDG_DATA_HOME: join(home, '.local/share'), XDG_CACHE_HOME: join(home, '.cache'), DISABLE_AUTOUPDATER: '1' });

// npm installs claude as a .cmd shim on Windows, which Node only starts through a shell.
const win = process.platform === 'win32';
const claude = args => {
  const r = spawnSync('claude', win ? args.map(a => `"${a}"`) : args, { cwd: project, env, encoding: 'utf8', timeout: 120000, shell: win, stdio: ['ignore', 'pipe', 'pipe'] });
  return { ...r, out: (r.stdout || '') + (r.stderr || '') };
};

let step = 0;
const ok = msg => console.log(`ok ${++step} ${msg}`);
const die = (msg, detail) => {
  console.error(`FAIL ${msg}`);
  if (detail) console.error(String(detail).trim().split('\n').slice(-40).join('\n'));
  console.error(`(temp files kept in ${tmp})`);
  process.exit(1);
};
// Checks that read undocumented text (plugin details output, the debug log) warn instead of failing, so a new
// Claude Code release that rewords them doesn't turn CI red by itself. CRUX_SMOKE_STRICT=1 makes them fail.
let warned = 0;
const soft = (msg, detail) => {
  if (process.env.CRUX_SMOKE_STRICT === '1') die(msg, detail);
  warned++; console.warn(`WARN ${msg} (undocumented output; check by hand)`);
  if (detail) console.warn(String(detail).trim().split('\n').slice(-15).join('\n'));
};
// Whole stdout as JSON (list prints it pretty), else its last JSON line (install --json prints one result line).
const lastJson = s => { try { return JSON.parse(s); } catch { return JSON.parse(s.trim().split('\n').filter(l => /^[[{]/.test(l)).pop() ?? 'null'); } };

const ver = claude(['--version']);
if (ver.status !== 0) die('claude --version (is Claude Code on PATH?)', ver.out || ver.error);
console.log(`claude ${ver.stdout.trim()}, temp HOME ${home}`);

const add = claude(['plugin', 'marketplace', 'add', root]);
if (add.status !== 0) die(`claude plugin marketplace add ${root}`, add.out);
ok(`claude plugin marketplace add <repo> added ${market}`);

const inst = claude(['plugin', 'install', id, '--json']);
let res; try { res = lastJson(inst.stdout); } catch { res = null; }
if (inst.status !== 0 || res?.outcome !== 'ok') die(`claude plugin install ${id} --json`, inst.out);
ok(`claude plugin install ${id}: ${res.message}`);

const list = claude(['plugin', 'list', '--json']);
let entry; try { entry = lastJson(list.stdout)?.find(p => p.id === id); } catch { entry = null; }
if (list.status !== 0 || !entry) die(`claude plugin list --json shows ${id}`, list.out);
if (entry.enabled !== true) die(`${id} is enabled`, JSON.stringify(entry, null, 2));
const installed = entry.installPath;
if (!installed || !existsSync(join(installed, '.claude-plugin/plugin.json'))) die('installed copy is on disk', JSON.stringify(entry, null, 2));
ok(`claude plugin list --json: ${id} ${entry.version} enabled, installed at ${installed}`);

const det = claude(['plugin', 'details', id]);
const m = det.stdout.match(/^\s*Skills \((\d+)\)\s+(.+)$/m);
const listed = m ? m[2].split(',').map(s => s.trim()).filter(Boolean).sort() : [];
if (det.status !== 0) die(`claude plugin details ${id}`, det.out);
if (listed.join() !== skills.join()) soft(`claude plugin details ${id} lists the ${skills.length} skills in skills/ (${skills.join(', ')})`, det.out);
const hooks = det.stdout.match(/^\s*Hooks \(\d+\)\s+(.+?)(\s{2}|$)/m)?.[1] ?? '';
if (!/\bSessionStart\b/.test(hooks)) soft(`claude plugin details ${id} lists the SessionStart hook`, det.out);
ok(`claude plugin details: ${listed.length} skills (${listed.join(', ')}); hooks ${hooks}`);

const ss = spawnSync(process.execPath, [join(installed, 'claude-hooks/session-start.mjs')], { env: { ...env, CLAUDE_PLUGIN_ROOT: installed }, encoding: 'utf8', timeout: 30000 });
if (ss.status !== 0 || ss.stdout.trim() !== core) die("installed copy's session-start hook prints the core", ss.stdout + ss.stderr);
ok(`installed session-start.mjs prints the core (${core.split('\n').filter(Boolean).length} lines)`);

const init = claude(['--init-only', '--debug-file', log]);
if (init.status !== 0) die('claude --init-only exits 0', init.out);
if (!existsSync(log)) die(`claude --init-only --debug-file wrote ${log}`, init.out);
const text = readFileSync(log, 'utf8');
const ran = text.split('\n').find(l => /SessionStart:startup/.test(l) && l.includes(id) && /status 0/.test(l));
if (!ran) soft(`debug log shows ${id}'s SessionStart:startup hook finishing with status 0`, text.split('\n').filter(l => /hook/i.test(l)).join('\n'));
// The log quotes hook output as an escaped string, so look for each core line in its escaped form.
const missing = core.split('\n').filter(Boolean).filter(l => !text.includes(JSON.stringify(l).slice(1, -1)));
if (ran && missing.length) soft('debug log carries the core text from the SessionStart hook; missing lines:', missing.join('\n'));
ok('claude --init-only exits 0' + (ran && !missing.length ? '; its debug log shows the SessionStart hook injecting the full core' : ''));

rmSync(tmp, { recursive: true, force: true });
console.log(`smoke-install: all ${step} checks passed${warned ? `, ${warned} warning(s)` : ''}`);
