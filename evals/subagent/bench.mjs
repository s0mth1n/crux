// Stand-in head-to-head where helper agents (subagents) play the coding agent, for when the claude CLI can't run headless.
//   node evals/subagent/bench.mjs setup [dir] [--cells=coding|general|a,b] [--arms=none,crux] [--reps=2]
//                                               build one scratch run folder and one prompt file per arm x cell x rep
//   (then give each prompts/<id>.md to its own helper agent, with "work only inside the folder it names")
//   node evals/subagent/bench.mjs grade [dir]   score every run with the repo's graders into results.jsonl
//   node evals/subagent/bench.mjs table [dir]   per-cell means
// Vendor arms come from evals/arms/fetch.sh (gitignored, not redistributed). See docs/EVIDENCE.md for what this does not measure.
import { readFileSync, writeFileSync, mkdirSync, rmSync, appendFileSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { TASKS } from '../tasks.mjs';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const [cmd = 'table', dirArg = '/tmp/crux-bench'] = process.argv.slice(2).filter(a => !a.startsWith('--'));
const opt = (k, d) => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').slice(k.length + 3) || d;
const DIR = resolve(dirArg), RUNS = join(DIR, 'runs.json');
const body = p => readFileSync(join(REPO, p), 'utf8').replace(/^---\n[\s\S]*?\n---\n/, '');
// The toolkit skill a crux user would get for the cell (by its description); the bench pastes it after the core.
const skillFor = t => /^review/.test(t) ? 'review' : /^(unslop|gen-tighten)/.test(t) ? 'unslop' : t === 'gen-sources' ? 'research' : null;
const vendor = n => readFileSync(join(REPO, 'evals/arms/vendor', n + '.md'), 'utf8');
const crux = t => body('skills/crux/SKILL.md') + (skillFor(t) ? '\n\n(The following skill applies to this task.)\n' + body(`skills/${skillFor(t)}/SKILL.md`) : '');
const ARMS = { none: () => '', crux, ponytail: () => vendor('ponytail'), superpowers: () => vendor('superpowers'), mattpocock: () => vendor('mattpocock') };
const CODING = 'fix-py,fix-js,review2-py,review2-js,feature2-py,refactor-js,tests-js,unslop-py';
const GENERAL = 'gen-summary,gen-data,gen-sources,gen-reply,gen-tighten';
const CELLS = opt('cells', CODING).replace('coding', CODING).replace('general', GENERAL).split(',');
const ARM_LIST = opt('arms', Object.keys(ARMS).join(',')).split(',');
const REPS = +opt('reps', 2);

if (cmd === 'setup') {
  rmSync(join(DIR, 'runs'), { recursive: true, force: true }); rmSync(join(DIR, 'prompts'), { recursive: true, force: true }); mkdirSync(join(DIR, 'prompts'), { recursive: true });
  const runs = [];
  for (const arm of ARM_LIST) for (const task of CELLS) for (let rep = 1; rep <= REPS; rep++) {
    const id = `${arm}__${task}__${rep}`, dir = join(DIR, 'runs', id);
    mkdirSync(dir, { recursive: true }); TASKS[task].setup(dir);
    if (!existsSync(join(dir, '.git'))) for (const a of [['init', '-q'], ['add', '-A'], ['commit', '-qm', 'start', '--allow-empty']])
      spawnSync('git', ['-c', 'user.email=bench@example.com', '-c', 'user.name=bench', ...a], { cwd: dir });
    const rules = ARMS[arm](task).trim();
    writeFileSync(join(DIR, 'prompts', id + '.md'), (rules ? `# Your working rules\n\nFollow these rules while you do the task.\n\n<rules>\n${rules}\n</rules>\n\n` : '')
      + `# Your task\n\nYour working directory is ${dir}. Do all work there (cd into it first). Use only files inside it.\n\n${TASKS[task].prompt}\n`);
    runs.push({ id, arm, task, rep, dir });
  }
  writeFileSync(RUNS, JSON.stringify(runs, null, 1));
  console.log(`${runs.length} runs in ${DIR}`);
} else if (cmd === 'grade') {
  const out = join(DIR, 'results.jsonl'); rmSync(out, { force: true });
  for (const r of JSON.parse(readFileSync(RUNS, 'utf8'))) {
    let g; try { g = TASKS[r.task].grade(r.dir); } catch (e) { g = { score: 0, graderError: String(e).slice(0, 200) }; }
    appendFileSync(out, JSON.stringify({ arm: r.arm, task: r.task, rep: r.rep, ...g }) + '\n');
  }
  console.log('wrote', out);
} else {
  const rows = readFileSync(join(DIR, 'results.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
  const arms = [...new Set(rows.map(r => r.arm))], tasks = [...new Set(rows.map(r => r.task))];
  // tokens.json (optional): { "<arm>__<cell>__<rep>": { tokens, tool_uses } } as the helper-agent runner reported them.
  const tok = existsSync(join(DIR, 'tokens.json')) ? JSON.parse(readFileSync(join(DIR, 'tokens.json'), 'utf8')) : {};
  const mean = s => s.reduce((a, b) => a + b, 0) / s.length, sc = (a, t) => rows.filter(r => r.arm === a && (!t || r.task === t)).map(r => +r.score);
  console.log(['cell', ...arms].join(' | '));
  for (const t of tasks) console.log([t, ...arms.map(a => sc(a, t).length ? mean(sc(a, t)).toFixed(2) : '-')].join(' | '));
  console.log(['mean', ...arms.map(a => mean(sc(a)).toFixed(3))].join(' | '));
  const tk = a => Object.entries(tok).filter(([id]) => id.startsWith(a + '__') && tasks.includes(id.split('__')[1])).map(([, v]) => v);
  if (tk('none').length) {
    const base = mean(tk('none').map(v => v.tokens));
    console.log(['tokens vs none', ...arms.map(a => tk(a).length ? `${mean(tk(a).map(v => v.tokens)) >= base ? '+' : ''}${Math.round(mean(tk(a).map(v => v.tokens)) - base)}` : '-')].join(' | '));
    console.log(['tool calls', ...arms.map(a => tk(a).length ? mean(tk(a).map(v => v.tool_uses)).toFixed(1) : '-')].join(' | '));
  }
}
