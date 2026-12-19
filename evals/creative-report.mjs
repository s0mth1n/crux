// Usage: node evals/creative-report.mjs <results.jsonl>...
// Per task and arm: format-valid rate, how alike the answers are (mean pairwise Jaccard similarity of word sets, lower = more varied),
// how much of the brief they use (share of brief keywords hit), stock-word rate (share of answers using a cliche word), mean tokens.
import { readFileSync } from 'node:fs';
import { BRIEFS } from './creative.mjs';

const rows = process.argv.slice(2).flatMap(f => readFileSync(f, 'utf8').trim().split('\n').map(JSON.parse)).filter(r => r.task in BRIEFS);
const words = t => new Set((String(t).toLowerCase().match(/[a-zÀ-ɏ][a-zÀ-ɏ'-]+/g) || []).filter(w => w.length > 2));
const jac = (a, b) => { const i = [...a].filter(x => b.has(x)).length; return i / (a.size + b.size - i || 1); };
const mean = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN);
// Fewer than two answers has no pairwise similarity, and no answers has no rates: print n/a rather than NaN.
const fmt = x => (Number.isFinite(x) ? x.toFixed(2) : 'n/a');
const hue = c => { const [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b); if (mx === mn) return 0; const d = mx - mn; const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return ((h * 60) + 360) % 360; };

const groups = {};
for (const r of rows) (groups[`${r.harness}/${r.model}/${r.mode} ${r.task}`] ??= {})[r.arm] ??= [];
for (const r of rows) groups[`${r.harness}/${r.model}/${r.mode} ${r.task}`][r.arm].push(r);

for (const [key, arms] of Object.entries(groups)) {
  const b = BRIEFS[key.split(' ')[1]];
  console.log(`\n${key}`);
  console.log('arm'.padEnd(26) + 'n  valid  alike  brief-use  stock  fired                tokens');
  for (const [arm, rs] of Object.entries(arms)) {
    const ans = rs.filter(r => r.answer);
    const sets = ans.map(r => words(r.answer));
    const sims = []; for (let i = 0; i < sets.length; i++) for (let j = i + 1; j < sets.length; j++) sims.push(jac(sets[i], sets[j]));
    const keyUse = mean(ans.map(r => { const w = words(r.answer); return b.keys.filter(k => w.has(k)).length / b.keys.length; }));
    const stock = mean(ans.map(r => +b.stock.some(s => words(r.answer).has(s))));
    const fired = [...new Set(rs.flatMap(r => r.skillsUsed || []))].join(',') || '-';
    const uniq = new Set(ans.map(r => r.answer.trim().toLowerCase())).size;
    console.log(arm.padEnd(26) + String(rs.length).padEnd(3) + fmt(mean(rs.map(r => r.score))).padEnd(7) + fmt(mean(sims)).padEnd(7) + fmt(keyUse).padEnd(11) + fmt(stock).padEnd(7) + fired.slice(0, 20).padEnd(21) + Math.round(mean(rs.map(r => r.tokens || 0))) + `   (${uniq}/${ans.length} distinct)`);
  }
  if (key.endsWith('creative-poster')) for (const [arm, rs] of Object.entries(arms)) {
    const hs = rs.flatMap(r => { try { return JSON.parse(r.answer.replace(/^```(?:json)?|```$/gm, '')).palette.map(hue); } catch { return []; } });
    const bins = new Set(hs.map(h => Math.floor(h / 30)));
    console.log(`  ${arm}: colours land in ${bins.size}/12 hue bands across ${hs.length} swatches`);
  }
}
console.log('\nalike = mean pairwise Jaccard of word sets (1 = identical). brief-use = share of brief keywords the answer uses. stock = share of answers with a stock word. Diversity is not quality.');
