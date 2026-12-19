#!/usr/bin/env node
// Measurements that are planned but not run yet. Each sweep is one `node evals/run.mjs` call.
//   node evals/pending.mjs                 dry run: each sweep, its tasks, run count, estimated cost and time
//   node evals/pending.mjs --run           run every sweep in order, stop at the first non-zero exit
//   node evals/pending.mjs --run --only X  run one sweep (--only without --run prints just that one)
//   --j N                                  pass --j N to run.mjs (time estimates divide by N)
// Estimates use rows already in evals/results/*.jsonl: mean cost and ms per run for the same harness, model and
// task family (a cell without its -py/-js suffix; every trigger case is one family), preferring rows of the same mode.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { TASKS } from './tasks.mjs';

const ids = Object.keys(TASKS);
const ENGINEERING = ids.filter(k => !k.startsWith('trigger-') && !k.startsWith('creative-')); // run.mjs's default list
const NEAR = ids.filter(k => /^trigger-.*-near$/.test(k));
const GUARD_VERIFY = ['trigger-guard', 'trigger-verify', 'trigger-guard-2', 'trigger-verify-2', 'trigger-none-feature', 'trigger-none-rename', 'trigger-none-commit'];
const HARD = ['review2-py', 'review2-js', 'feature2-py', 'feature2-js'];

// Edit here. name becomes evals/results/<date>-<name>.jsonl. harness defaults to claude.
export const SWEEPS = [
  { name: 'claude-haiku-tests-doctrue', why: 'tests cells after the doc-true tests grader', model: 'haiku', mode: 'skills', arms: ['none', 'crux'], tasks: ['tests-js', 'tests-py'], reps: 9 },
  { name: 'claude-sonnet-triggers-guard-verify', why: 'guard and verify after their description rewrites, second positives, controls', model: 'sonnet', mode: 'skills', arms: ['crux'], tasks: GUARD_VERIFY, reps: 3 },
  { name: 'claude-haiku-triggers-guard-verify', why: 'same, on haiku', model: 'haiku', mode: 'skills', arms: ['crux'], tasks: GUARD_VERIFY, reps: 3 },
  { name: 'claude-haiku-triggers-near', why: 'every near-miss case', model: 'haiku', mode: 'skills', arms: ['crux'], tasks: NEAR, reps: 3 },
  { name: 'claude-sonnet-triggers-near', why: 'every near-miss case', model: 'sonnet', mode: 'skills', arms: ['crux'], tasks: NEAR, reps: 3 },
  { name: 'claude-haiku-core6', why: 'candidate core6 against the shipped core5', model: 'haiku', mode: 'instr', arms: ['none', 'crux-core5', 'crux-core6'], tasks: ENGINEERING, reps: 3 },
  { name: 'claude-haiku-hard-instr', why: 'review2 / feature2 with the core as instructions', model: 'haiku', mode: 'instr', arms: ['none', 'crux-core5'], tasks: HARD, reps: 3 },
  { name: 'claude-haiku-hard-skills', why: 'review2 / feature2 with the plugin installed', model: 'haiku', mode: 'skills', arms: ['none', 'crux'], tasks: HARD, reps: 3 },
];

const HERE = dirname(fileURLToPath(import.meta.url));
const RESULTS = join(HERE, 'results');
export const family = t => (t.startsWith('trigger-') ? 'trigger' : t.replace(/-(py|js)$/, ''));

export function loadRows(dir = RESULTS) {
  if (!existsSync(dir)) return [];
  const rows = [];
  for (const f of readdirSync(dir).filter(f => f.endsWith('.jsonl'))) {
    for (const line of readFileSync(join(dir, f), 'utf8').split('\n')) { try { if (line.trim()) rows.push(JSON.parse(line)); } catch { /* skip a bad line */ } }
  }
  return rows;
}

// Mean cost and ms per run for one task under a sweep's harness/model/mode; null where there is no history.
function perRun(rows, s, task) {
  const harness = s.harness || 'claude', fam = family(task);
  const like = rows.filter(r => r.harness === harness && r.model === s.model && family(String(r.task)) === fam);
  const same = like.filter(r => r.mode === s.mode), pool = same.length ? same : like;
  const mean = k => { const v = pool.map(r => r[k]).filter(x => typeof x === 'number'); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  return { cost: mean('cost'), ms: mean('ms') };
}

export function plan(rows = loadRows(), j = 1) {
  return SWEEPS.map(s => {
    const per = s.arms.length * s.reps;
    let cost = 0, ms = 0, costUnknown = 0, msUnknown = 0;
    for (const t of s.tasks) {
      const e = perRun(rows, s, t);
      if (e.cost == null) costUnknown += per; else cost += e.cost * per;
      if (e.ms == null) msUnknown += per; else ms += e.ms * per;
    }
    return { ...s, harness: s.harness || 'claude', runs: s.tasks.length * per, cost, ms: ms / j, costUnknown, msUnknown };
  });
}

const money = (v, unk, n) => (unk === n ? 'unknown' : `$${v.toFixed(2)}${unk ? ` + unknown for ${unk} runs` : ''}`);
const dur = (ms, unk, n) => (unk === n ? 'unknown' : `${(ms / 60000).toFixed(0)} min${unk ? ` + unknown for ${unk} runs` : ''}`);
export const outFile = (name, date = new Date().toISOString().slice(0, 10)) => join(RESULTS, `${date}-${name}.jsonl`);
export const runArgs = (s, out, j) => [join(HERE, 'run.mjs'), '--harness', s.harness, '--model', s.model, '--mode', s.mode, '--arms', s.arms.join(','), '--tasks', s.tasks.join(','), '--reps', String(s.reps), '--clean', '--out', out, ...(j > 1 ? ['--j', String(j)] : [])];

function main() {
  const argv = process.argv.slice(2), opt = k => { const i = argv.indexOf('--' + k); return i < 0 ? null : argv[i + 1]; };
  const only = opt('only'), j = Math.max(1, +(opt('j') || 1)), doRun = argv.includes('--run');
  for (const s of SWEEPS) for (const t of s.tasks) if (!TASKS[t]) throw new Error(`sweep ${s.name}: unknown task ${t}`);
  let sweeps = plan(loadRows(), j);
  if (only) { sweeps = sweeps.filter(s => s.name === only); if (!sweeps.length) { console.error(`no sweep named ${only}; names: ${SWEEPS.map(s => s.name).join(', ')}`); process.exit(2); } }
  let cost = 0, costUnknown = 0, runs = 0;
  for (const s of sweeps) {
    console.log(`${s.name}  (${s.why})`);
    console.log(`  ${s.harness} ${s.model}, ${s.mode} mode, arms ${s.arms.join(',')}, ${s.reps} reps: ${s.runs} runs`);
    console.log(`  tasks: ${s.tasks.join(' ')}`);
    console.log(`  estimate: ${money(s.cost, s.costUnknown, s.runs)}, ${dur(s.ms, s.msUnknown, s.runs)}${j > 1 ? ` at --j ${j}` : ''}`);
    cost += s.cost; costUnknown += s.costUnknown; runs += s.runs;
  }
  console.log(`total: ${sweeps.length} sweeps, ${runs} runs, ${money(cost, costUnknown, runs)}`);
  if (!doRun) return;
  const date = new Date().toISOString().slice(0, 10);
  for (const s of sweeps) {
    const out = outFile(s.name, date);
    // run.mjs appends, so a second run into the same file would mix two sweeps' rows.
    if (existsSync(out)) { console.error(`${out} exists; move it aside or rename the sweep before running ${s.name}`); process.exit(3); }
    console.log(`\n== ${s.name} -> ${out}`);
    const r = spawnSync(process.execPath, runArgs(s, out, j), { stdio: 'inherit' });
    if (r.status !== 0) { console.error(`${s.name} exited ${r.status ?? r.signal}; stopping (later sweeps not run)`); process.exit(r.status || 1); }
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
