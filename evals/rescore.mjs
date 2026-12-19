#!/usr/bin/env node
// Re-scores recorded rows with the current graders where the row holds enough to do it, and prints JSON lines.
//   node evals/rescore.mjs evals/results/*.jsonl > /tmp/rescored.jsonl && node evals/report.mjs /tmp/rescored.jsonl
// Only the refactor cells can be re-scored from a row (behavior and line counts are recorded). Other rows pass through.
import { readFileSync } from 'node:fs';
import { refactorScore } from './tasks.mjs';
for (const f of process.argv.slice(2)) for (const l of readFileSync(f, 'utf8').split('\n').filter(Boolean)) {
  const r = JSON.parse(l);
  if (/^refactor-/.test(r.task) && r.loc != null && r.locWas) Object.assign(r, refactorScore(r.behavior ?? r.score, r.loc / r.locWas), { rescored: true });
  console.log(JSON.stringify(r));
}
