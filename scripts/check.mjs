#!/usr/bin/env node
// Repo checks for crux. No dependencies. Run: node scripts/check.mjs
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = p => readFileSync(join(root, p), 'utf8');
const errors = [];
const fail = m => errors.push(m);

// Limits. agy: name == directory, description <= 1024, read_file returns <= 800 lines / 45 KiB.
const DESC_MAX = 1024, LINES_MAX = 800, BYTES_MAX = 45 * 1024;
const DESC_WORDS_EACH = 35, DESC_WORDS_TOTAL = 520, DESC_WORDS_AUTO = 420; // descriptions are what sits in context for every task; AUTO counts only skills the model may invoke itself
let descTotal = 0, descAuto = 0;
const WORD_BUDGET = { crux: 170 }; // body words of the always-loaded skill; raise only with eval evidence

// 1. One version everywhere.
const manifests = ['.claude-plugin/plugin.json', '.antigravity-plugin/plugin.json', '.cursor-plugin/plugin.json'];
const versions = new Map(manifests.map(m => [m, JSON.parse(read(m)).version]));
if (new Set(versions.values()).size !== 1) fail(`version mismatch: ${[...versions].map(([k, v]) => `${k}=${v}`).join(', ')}`);

// 2. Marketplaces point at a real plugin root, under the plugin's own name, at its version when they give one.
const plugin = JSON.parse(read('.claude-plugin/plugin.json'));
for (const mp of ['.claude-plugin/marketplace.json', '.cursor-plugin/marketplace.json']) {
  for (const p of JSON.parse(read(mp)).plugins) {
    if (!existsSync(join(root, p.source, 'skills'))) fail(`${mp}: source ${p.source} has no skills/`);
    if (p.name !== plugin.name) fail(`${mp}: plugin name "${p.name}" is not "${plugin.name}"`);
    if (p.version != null && p.version !== plugin.version) fail(`${mp}: version ${p.version} is not ${plugin.version}`);
  }
}
for (const m of manifests) { const n = JSON.parse(read(m)).name; if (n !== plugin.name) fail(`${m}: name "${n}" is not "${plugin.name}"`); }

// 2b. Cursor manifests use only the keys of Cursor's schemas (github.com/cursor/plugins, schemas/), which reject any other key,
// and every component path they declare is relative and exists.
const CURSOR_KEYS = {
  plugin: 'name displayName description version minClientVersions author publisher homepage repository license logo keywords category tags commands agents skills rules hooks variables mcpServers',
  marketplace: 'name owner metadata plugins', entry: 'name source description minClientVersions', person: 'name email',
};
const extra = (obj, keys, where) => { for (const k of Object.keys(obj ?? {})) if (!CURSOR_KEYS[keys].split(' ').includes(k)) fail(`${where}: key "${k}" is not in Cursor's schema`); };
{
  const cp = JSON.parse(read('.cursor-plugin/plugin.json')), cm = JSON.parse(read('.cursor-plugin/marketplace.json'));
  extra(cp, 'plugin', '.cursor-plugin/plugin.json'); extra(cp.author, 'person', '.cursor-plugin/plugin.json author');
  extra(cm, 'marketplace', '.cursor-plugin/marketplace.json'); extra(cm.owner, 'person', '.cursor-plugin/marketplace.json owner');
  for (const e of cm.plugins) extra(e, 'entry', `.cursor-plugin/marketplace.json plugin ${e.name}`);
  if (cp.description !== plugin.description) fail('.cursor-plugin/plugin.json: description differs from .claude-plugin/plugin.json');
  for (const k of ['logo', 'skills', 'rules', 'agents', 'commands', 'hooks']) for (const p of [cp[k]].flat().filter(x => typeof x === 'string')) {
    if (p.startsWith('/') || p.split('/').includes('..') || !existsSync(join(root, p))) fail(`.cursor-plugin/plugin.json: ${k} path "${p}" must be relative and exist`);
  }
}

// 3. Skills: frontmatter, size, word budget, no harness-specific tool names in the body.
// Skills are general: no language, framework or test-runner names in the text (git and PR skills are about git by design).
const STACK_NAMES = /\b(python|javascript|typescript|node\.?js|pytest|unittest|jest|vitest|npm|pip|cargo|golang|rustc|java|ruby|django|flask|react|try\/except|try\/catch)\b|\.(py|js|ts|rs|go|rb)\b/i;
const TOOL_NAMES = /\b(AskUserQuestion|TodoWrite|ExitPlanMode|invoke_subagent|ask_question|update_steps|run_command|read_file|write_file|edit_file)\b/;
for (const dir of readdirSync(join(root, 'skills'))) {
  const rel = `skills/${dir}/SKILL.md`;
  if (!existsSync(join(root, rel))) { fail(`${rel} missing`); continue; }
  const text = read(rel);
  const m = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) { fail(`${rel}: no frontmatter`); continue; }
  const fm = Object.fromEntries(m[1].split('\n').map(l => l.match(/^(\w[\w-]*):\s*(.*)$/)).filter(Boolean).map(x => [x[1], x[2].replace(/^"|"$/g, '')]));
  if (fm.name !== dir) fail(`${rel}: name "${fm.name}" must equal directory "${dir}"`);
  if (!fm.description) fail(`${rel}: no description`);
  else if (fm.description.length > DESC_MAX) fail(`${rel}: description is ${fm.description.length} chars, max ${DESC_MAX}`);
  const dw = (fm.description || '').split(/\s+/).filter(Boolean).length; descTotal += dw; if (fm['disable-model-invocation'] !== 'true') descAuto += dw;
  if (dw > DESC_WORDS_EACH) fail(`${rel}: description is ${dw} words, max ${DESC_WORDS_EACH}`);
  if (text.split('\n').length > LINES_MAX || Buffer.byteLength(text) > BYTES_MAX) fail(`${rel}: over ${LINES_MAX} lines or 45 KiB`);
  const words = m[2].split(/\s+/).filter(Boolean).length;
  if (WORD_BUDGET[dir] && words > WORD_BUDGET[dir]) fail(`${rel}: ${words} body words, budget ${WORD_BUDGET[dir]}`);
  const t = m[2].match(TOOL_NAMES);
  if (t) fail(`${rel}: names a harness tool (${t[0]}); skills must not`);
  const sn = `${m[1]}\n${m[2]}`.match(STACK_NAMES);
  if (sn) fail(`${rel}: names a language or stack (${sn[0]}); skills must stay general`);
}

// 4. The README's skill table names exactly the skills that exist, and every "<n> on-demand" count matches them.
const skillDirs = readdirSync(join(root, 'skills')).filter(d => statSync(join(root, 'skills', d)).isDirectory());
const readme = read('README.md');
const listed = new Set([...readme.matchAll(/\/crux:([\w-]+)`/g)].map(x => x[1]));
for (const n of listed) if (!skillDirs.includes(n)) fail(`README.md names /crux:${n}, but skills/${n} does not exist`);
for (const d of skillDirs) if (!listed.has(d)) fail(`README.md skill table is missing /crux:${d}`);
for (const f of ['README.md', ...manifests, '.claude-plugin/marketplace.json', '.cursor-plugin/marketplace.json']) {
  for (const x of read(f).matchAll(/(\d+) on-demand/g)) if (+x[1] !== skillDirs.length - 1) fail(`${f}: says ${x[1]} on-demand skills, skills/ has ${skillDirs.length - 1} besides crux`);
}

if (descTotal > DESC_WORDS_TOTAL) fail(`skill descriptions total ${descTotal} words, max ${DESC_WORDS_TOTAL}`);
if (descAuto > DESC_WORDS_AUTO) fail(`auto-invocable descriptions total ${descAuto} words, max ${DESC_WORDS_AUTO}`);
console.log(`description words: ${descTotal} / ${DESC_WORDS_TOTAL} (auto-invocable ${descAuto} / ${DESC_WORDS_AUTO})`);

// 5. The harnesses' own validators, when installed.
const run = (cmd, args) => spawnSync(cmd, args, { cwd: root, encoding: 'utf8' });
const ht = run('node', ['scripts/test-hooks.mjs']);
if (ht.status !== 0) fail(`hook tests: ${(ht.stderr || ht.stdout).trim().split('\n').slice(0, 3).join(' | ')}`);
const dt = run('node', ['scripts/test-doctor.mjs']);
if (dt.status !== 0) fail(`doctor tests: ${(dt.stderr || dt.stdout).trim().split('\n').slice(0, 3).join(' | ')}`);
for (const f of ['claude-hooks/hooks.json', 'claude-hooks/session-start.mjs', 'claude-hooks/guard.mjs', 'scripts/doctor.mjs', 'rules/crux.md', 'cursor-rules/crux.mdc']) if (!existsSync(join(root, f))) fail(`${f} missing`);
for (const [cmd, args] of [['claude', ['plugin', 'validate', '.']], ['agy', ['plugin', 'validate', '.', '--strict']]]) {
  const r = run(cmd, args);
  if (r.error) console.log(`skip: ${cmd} not installed`);
  else if (r.status !== 0) fail(`${cmd} ${args.join(' ')} failed:\n${r.stdout}${r.stderr}`);
}

if (errors.length) { console.error(errors.map(e => `FAIL ${e}`).join('\n')); process.exit(1); }
console.log('ok');
