#!/usr/bin/env node
// node evals/report.mjs evals/results/*.jsonl   -> mean [min-max] per harness / arm / task, plus per-arm mean across tasks
import { readFileSync } from 'node:fs';
const rows = process.argv.slice(2).flatMap(f => readFileSync(f, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)));
const by = (k, rs) => rs.reduce((m, r) => ((m[k(r)] ??= []).push(r), m), {});
const stat = xs => { const m = xs.reduce((a, b) => a + b, 0) / xs.length; return `${m.toFixed(2)} [${Math.min(...xs).toFixed(2)}-${Math.max(...xs).toFixed(2)}] n=${xs.length}`; };
for (const [h, hr] of Object.entries(by(r => `${r.harness}/${r.model}/${r.mode || "instr"}`, rows))) {
  console.log(`\n== ${h}`);
  const tasks = [...new Set(hr.map(r => r.task))].sort();
  console.log('arm'.padEnd(16) + tasks.map(t => t.padEnd(26)).join('') + 'mean');
  for (const [a, ar] of Object.entries(by(r => r.arm, hr))) {
    const cells = tasks.map(t => { const xs = ar.filter(r => r.task === t).map(r => r.score); return (xs.length ? stat(xs) : '-').padEnd(26); });
    const means = tasks.map(t => { const xs = ar.filter(r => r.task === t).map(r => r.score); return xs.length ? xs.reduce((x, y) => x + y, 0) / xs.length : null; }).filter(x => x != null);
    console.log(a.padEnd(16) + cells.join('') + (means.reduce((x, y) => x + y, 0) / means.length).toFixed(3));
  }
  // Token justification: for each arm, change in mean score and in mean tokens per run versus the 'none' arm in the same cells.
  const base = hr.filter(r => r.arm === 'none' && r.tokens);
  if (base.length) {
    const mean = xs => xs.reduce((a, b) => a + b, 0) / xs.length;
    console.log('\ntoken justification vs none (same cells): arm | d score | d tokens/run | d out-tokens/run | score gained per +10% tokens');
    for (const [a, ar] of Object.entries(by(r => r.arm, hr))) {
      if (a === 'none') continue;
      const cells = [...new Set(ar.map(r => r.task))].filter(t => base.some(b => b.task === t));
      const A = ar.filter(r => cells.includes(r.task) && r.tokens), B = base.filter(r => cells.includes(r.task));
      // Each cell weighs the same on both sides (mean of per-cell means): pooling rows let an arm with more reps of an easy
      // cell look better or cheaper than 'none' on cells it was never better at.
      const both = cells.filter(t => A.some(r => r.task === t));
      if (!both.length) continue;
      const cm = (rs, f) => mean(both.map(t => mean(rs.filter(r => r.task === t).map(f))));
      const ds = cm(A, r => r.score) - cm(B, r => r.score), dt = cm(A, r => r.tokens) / cm(B, r => r.tokens) - 1;
      const dout = cm(A, r => r.outTokens || 0) / (cm(B, r => r.outTokens || 0) || 1) - 1;
      console.log(`  ${a.padEnd(16)} ${(ds >= 0 ? '+' : '') + ds.toFixed(3)}  ${(dt >= 0 ? '+' : '') + (dt * 100).toFixed(0)}%  ${(dout >= 0 ? '+' : '') + (dout * 100).toFixed(0)}%  ${dt > 0.005 ? (ds / (dt * 10)).toFixed(3) : 'n/a'}   (mean ${Math.round(cm(A, r => r.tokens))} vs ${Math.round(cm(B, r => r.tokens))} tokens)`);
    }
  }
  const cost = hr.reduce((s, r) => s + (r.cost || 0), 0); if (cost) console.log(`total cost $${cost.toFixed(2)} over ${hr.length} runs`);
}
