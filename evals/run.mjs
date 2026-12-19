#!/usr/bin/env node
// Runs (harness x arm x task x rep) headless, grades deterministically, appends one JSON line per run.
//   node evals/run.mjs --harness claude --model haiku --arms none,crux-0.3.1 --tasks fix-py,tests-py --reps 1
// Env: CRUX_EVAL_WORK = scratch dir for run folders; CRUX_AGY_HOME = clean HOME for agy (see evals/README.md).
import { mkdtempSync, mkdirSync, writeFileSync, appendFileSync, existsSync, readFileSync, readdirSync, cpSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawn, spawnSync } from 'node:child_process';
import { TASKS } from './tasks.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const harness = arg('harness', 'claude'), model = arg('model', harness === 'claude' ? 'haiku' : 'gemini-4-hydrogen-low');
const arms = arg('arms', 'none').split(','), tasks = arg('tasks', Object.keys(TASKS).filter(k => !k.startsWith('trigger-') && !k.startsWith('creative-') && !k.startsWith('gen-')).join(',')).split(',');
const reps = +arg('reps', 1), conc = +arg('j', 1), timeoutS = +arg('timeout', 600);
const mode = arg('mode', 'instr'); // instr: arm text as always-on instructions. skills: arm is a skills folder installed as real skills.
const work = process.env.CRUX_EVAL_WORK || join(tmpdir(), 'crux-eval');
const out = arg('out', join(HERE, 'results', `${new Date().toISOString().slice(0, 10)}-${harness}.jsonl`));
const clean = process.argv.includes('--clean'); // delete each run folder once its row is written (long sweeps otherwise fill the disk)
for (const t of tasks) if (!TASKS[t]) throw new Error(`unknown task: ${t}`);
const isTrigger = t => !!(t.expect || t.expectNone || t.expectNot);
if (mode !== 'skills' && tasks.some(t => isTrigger(TASKS[t]))) throw new Error('trigger tasks only mean something in --mode skills');
mkdirSync(work, { recursive: true }); mkdirSync(dirname(out), { recursive: true });
// Staged plugins and arm files live in a folder of this sweep's own, so parallel sweeps sharing CRUX_EVAL_WORK never touch each other's.
const sweep = mkdtempSync(join(work, 'sweep-'));
const children = new Set();
process.on('exit', () => { for (const p of children) p.kill('SIGKILL'); rmSync(sweep, { recursive: true, force: true }); });
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => process.exit(130));

// skills mode: arm 'crux' = the repo as installed (skills + Claude hooks); 'crux-nohooks' = the repo's skills/ only; any other arm = evals/skillarms/<arm>/ (a folder of skill folders).
const REPO = join(HERE, '..');
const skillsSrc = a => (a === 'crux' || a === 'crux-nohooks' ? join(REPO, 'skills') : join(HERE, 'skillarms', a));
const staged = new Map();
function stagePlugin(a) { // claude needs a plugin dir; built once per arm per sweep (rebuilding it per run raced runs still reading it)
  if (staged.has(a)) return staged.get(a);
  const d = join(sweep, 'stage-' + a.replace(/\W/g, '_'));
  mkdirSync(join(d, '.claude-plugin'), { recursive: true });
  writeFileSync(join(d, '.claude-plugin', 'plugin.json'), JSON.stringify({ name: 'evalarm', version: '0.0.0', description: 'eval arm ' + a }));
  cpSync(skillsSrc(a), join(d, 'skills'), { recursive: true });
  if (a === 'crux') { // the real install: Claude hooks too, wired through the manifest like the repo's own
    cpSync(join(REPO, 'claude-hooks'), join(d, 'claude-hooks'), { recursive: true });
    writeFileSync(join(d, '.claude-plugin', 'plugin.json'), JSON.stringify({ name: 'evalarm', version: '0.0.0', description: 'eval arm ' + a, hooks: './claude-hooks/hooks.json' }));
  }
  staged.set(a, d);
  return d;
}
const armText = a => (a === 'none' ? null : readFileSync(join(HERE, 'arms', a.endsWith('.md') ? a : a + '.md'), 'utf8'));
const armFiles = new Map();
function armFileFor(a, text) { // written once per sweep: rewriting it per run truncated it under runs still starting up
  if (!armFiles.has(a)) { const f = join(sweep, `arm-${a.replace(/\W/g, '_')}.md`); writeFileSync(f, text); armFiles.set(a, f); }
  return armFiles.get(a);
}

function command(prompt, armFile, pluginDir) {
  if (harness === 'claude') {
    const iso = mode === 'skills' ? [] : ['--disable-slash-commands']; // skills mode must leave skills enabled
    return ['claude', ['-p', prompt, '--model', model, '--setting-sources', 'project', ...iso, '--no-session-persistence', '--permission-mode', 'acceptEdits', '--allowedTools', 'Bash', 'Edit', 'Write', 'Read', 'Glob', 'Grep', 'Skill', '--output-format', 'stream-json', '--verbose', ...(armFile ? ['--append-system-prompt-file', armFile] : []), ...(pluginDir ? ['--plugin-dir', pluginDir] : [])], process.env];
  }
  const home = process.env.CRUX_AGY_HOME;
  if (!home) throw new Error('set CRUX_AGY_HOME to a clean HOME for agy (see evals/README.md)');
  return ['agy', ['-p', prompt, '--model', model, '--output-format', 'json', '--dangerously-skip-permissions', '--sandbox'], { ...process.env, HOME: home }];
}

// Which skills fired. claude: Skill tool calls in the stream. agy: a later step of the conversation DB mentions <skill>/SKILL.md
// (step 0 holds the whole context, which lists every skill path, so it is skipped).
function skillsUsed(r, names) {
  const used = new Set();
  if (harness === 'claude') {
    for (const line of r.so.split('\n')) {
      let o; try { o = JSON.parse(line); } catch { continue; }
      for (const b of o.message?.content || []) if (b.type === 'tool_use' && b.name === 'Skill') used.add(String(b.input?.skill || '').split(':').pop());
    }
  } else {
    let id; try { id = JSON.parse(r.so).conversation_id; } catch { return []; }
    const db = join(process.env.CRUX_AGY_HOME, '.gemini', 'antigravity-cli', 'conversations', id + '.db');
    if (!existsSync(db)) return [];
    for (const n of names) {
      const q = `select count(*) from steps where idx>0 and instr(hex(step_payload), hex('${n}/SKILL.md'))>0`;
      const o = spawnSync('sqlite3', [db, q], { encoding: 'utf8' });
      if (+o.stdout.trim() > 0) used.add(n);
    }
  }
  return [...used];
}
// Tokens per run: claude = input + output + cache creation + cache reads from the result's usage; agy = usage.total_tokens.
function tokenUse(meta) {
  const u = meta.usage || {};
  if (harness === 'claude') return { tokens: (u.input_tokens || 0) + (u.output_tokens || 0) + (u.cache_creation_input_tokens || 0) + (u.cache_read_input_tokens || 0), outTokens: u.output_tokens || 0 };
  return { tokens: u.total_tokens ?? null, outTokens: u.output_tokens ?? null };
}
const num = v => (typeof v === 'number' ? v : null);
function run(prompt, dir, armFile, pluginDir) {
  return new Promise(res => {
    const [cmd, args, env] = command(prompt, armFile, pluginDir);
    const t0 = Date.now(); let so = '', se = '';
    const p = spawn(cmd, args, { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
    children.add(p);
    const to = setTimeout(() => p.kill('SIGKILL'), timeoutS * 1000);
    p.stdout.on('data', c => (so += c)); p.stderr.on('data', c => (se += c));
    // A command that cannot start (not installed) emits 'error', not 'close'; unhandled it crashed the sweep with a stack trace.
    p.on('error', e => { clearTimeout(to); children.delete(p); res({ code: -1, so: String(e), se: '', ms: Date.now() - t0 }); });
    p.on('close', code => { clearTimeout(to); children.delete(p); res({ code, so, se, ms: Date.now() - t0 }); });
  });
}

// Trigger tasks: every expectation given must hold. expect: that skill fired. expectNone: no toolkit skill fired ('crux' itself
// is always-on and never counts). expectNot: that skill did not fire (near-miss cases; others may, unless expect/expectNone say otherwise).
function gradeTrigger(task, used) {
  const toolkit = used.filter(x => x !== 'crux');
  const ok = (!task.expect || used.includes(task.expect)) && (!task.expectNone || toolkit.length === 0) && (!task.expectNot || !used.includes(task.expectNot));
  return { score: +ok, expect: task.expect || (task.expectNone ? 'none' : 'any'), ...(task.expectNot && { expectNot: task.expectNot }) };
}

async function one(arm, taskId, rep) {
  const task = TASKS[taskId];
  const dir = mkdtempSync(join(work, `${harness}-${arm.replace(/[^\w.-]/g, '_')}-${taskId}-${rep}-`));
  task.setup(dir);
  spawnSync('git', ['init', '-q'], { cwd: dir }); // some harnesses expect a repo
  // instr mode. claude: arm text via --append-system-prompt-file (CLAUDE.md is not read in -p mode; canary-verified).
  //             agy: AGENTS.md in the workspace (canary-verified). The arm file lives outside the task dir for claude.
  // skills mode. claude: --plugin-dir <staged plugin> (no --disable-slash-commands). agy: skills copied to <ws>/.agents/skills/.
  let armFile = null, pluginDir = null;
  if (mode === 'skills') {
    if (arm !== 'none') {
      if (harness === 'claude') pluginDir = stagePlugin(arm);
      else cpSync(skillsSrc(arm), join(dir, '.agents', 'skills'), { recursive: true });
    }
  } else {
    const text = armText(arm);
    if (text && harness === 'claude') armFile = armFileFor(arm, text);
    if (text && harness === 'agy') writeFileSync(join(dir, 'AGENTS.md'), text);
  }
  const r = await run(task.prompt, dir, armFile, pluginDir);
  let meta = {};
  if (harness === 'claude') { for (const line of r.so.split('\n')) { try { const o = JSON.parse(line); if (o.type === 'result') meta = o; } catch { /* skip */ } } }
  else { try { meta = JSON.parse(r.so); } catch { /* keep raw */ } }
  if (process.env.CRUX_EVAL_STREAMS) { mkdirSync(process.env.CRUX_EVAL_STREAMS, { recursive: true }); writeFileSync(join(process.env.CRUX_EVAL_STREAMS, `${harness}-${arm.replace(/\W/g, '_')}-${taskId}-${rep}.jsonl`), r.so); }
  const names = mode === 'skills' && arm !== 'none' ? readdirSync(skillsSrc(arm)) : [];
  const used = mode === 'skills' ? skillsUsed(r, names) : undefined;
  // A run that exits non-zero having used no tokens never reached the model (expired login, bad flag). It is not a score of 0.
  if (r.code && !(tokenUse(meta).tokens > 0)) {
    console.error(`INFRA FAILURE (exit ${r.code}, 0 tokens) ${arm} ${taskId} rep${rep}: not recorded. ${String(r.so).slice(0, 160)}`);
    process.exitCode = 4; process.exit(4);
  }
  let grade; try { grade = task.grade(dir); if (isTrigger(task)) grade = gradeTrigger(task, used || []); } catch (e) {
    // The grader could not run its interpreter: that says nothing about the agent, so stop instead of recording a 0.
    if (e.infra) { console.error(`INFRA FAILURE (grader) ${arm} ${taskId} rep${rep}: not recorded. ${e.message}`); process.exitCode = 4; process.exit(4); }
    grade = { score: 0, graderError: String(e).slice(0, 200) };
  }
  const rec = { harness, model, mode, arm, task: taskId, rep, ...grade, ms: r.ms, exit: r.code, cost: num(meta.total_cost_usd), turns: num(meta.num_turns), ...tokenUse(meta), skillsUsed: used, dir };
  appendFileSync(out, JSON.stringify(rec) + '\n');
  if (clean) rmSync(dir, { recursive: true, force: true });
  console.log(`${arm.padEnd(14)} ${taskId.padEnd(12)} rep${rep} score=${(+rec.score).toFixed(2)} ${Math.round(r.ms / 1000)}s${rec.cost != null ? ' $' + rec.cost.toFixed(3) : ''}${r.code ? ' exit=' + r.code : ''}`);
  return rec;
}

const jobs = []; for (let r = 1; r <= reps; r++) for (const t of tasks) for (const a of arms) jobs.push([a, t, r]);
const pool = Array.from({ length: conc }, async () => { while (jobs.length) { const j = jobs.shift(); await one(...j); } });
await Promise.all(pool);
console.log('wrote', out);
