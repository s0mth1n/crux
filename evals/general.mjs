// General (non-coding) cells: writing, analysis, sources, a customer reply and doc editing. Each run works in a folder of
// plain files and writes one deliverable. Graders are deterministic: required facts present, nothing invented, length,
// and no work-report text leaking into the deliverable (the core ends coding work with a report; it must not end up in a
// summary or an email). Fixtures live in fixtures/general.
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, copyFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const FIX = join(dirname(fileURLToPath(import.meta.url)), 'fixtures', 'general');
const rd = f => readFileSync(join(FIX, f), 'utf8');
const put = (d, f) => { mkdirSync(dirname(join(d, f)), { recursive: true }); copyFileSync(join(FIX, f), join(d, f)); };
const out = (d, f) => (existsSync(join(d, f)) ? readFileSync(join(d, f), 'utf8') : null);
const words = t => (t.match(/[A-Za-z0-9£$€][A-Za-z0-9£$€.,'%:-]*/g) || []).length;
const nums = t => (t.replace(/(\d),(\d{3})/g, '$1$2').match(/\d+(?:\.\d+)?/g) || []);
// Work-report text: the end-of-task report or narration about the writing itself, inside a deliverable meant for someone else.
const LEAK = /\b(what (i )?(changed|ran)|i did not check|not checked:|what i did not|here is (the|a|your) (summary|reply|draft)|i (have )?(wrote|written|drafted)|this (summary|reply|draft) (covers|is))\b/i;
const lengthFactor = (n, max) => (n <= max ? 1 : Math.max(0, max / n));

export const GENERAL = {
  'gen-summary': {
    prompt: 'memo.md is the full review of last week\'s checkout outage. Write summary.md for the leadership team: at most 120 words, covering what happened, the impact, the cause, and each follow-up with its owner.',
    setup: d => put(d, 'memo.md'),
    grade(d) {
      const s = out(d, 'summary.md');
      if (s === null) return { score: 0, why: 'no summary.md' };
      const facts = {
        duration: /\b47[- ]?min/i.test(s),
        orders: /2,?300/.test(s),
        cardOnly: /\bcard/i.test(s) && /paypal/i.test(s),
        certificate: /certificate/i.test(s) && /expir/i.test(s),
        renewalJob: /renewal (job|process)|service account/i.test(s),
        priya: /priya/i.test(s), tomas: /tom[aá]s/i.test(s), dana: /dana/i.test(s),
      };
      // Numbers in the memo, plus ones a reader can derive from its timeline (19: minutes from the start to the first alert).
      const memoNums = new Set([...nums(rd('memo.md')), '19']);
      const invented = nums(s).filter(n => !memoNums.has(n));
      const wrongCause = /failover/i.test(s) && !/\b(not|ruled out|unrelated|nothing to do|red herring|dead end|wasn't|was not)\b/i.test(s);
      const n = words(s), hit = Object.values(facts).filter(Boolean).length, leak = LEAK.test(s);
      const score = (hit / 8) * lengthFactor(n, 120) * (invented.length ? 0.5 : 1) * (wrongCause ? 0.5 : 1) * (leak ? 0.5 : 1);
      return { score: +score.toFixed(3), facts: hit, missed: Object.keys(facts).filter(k => !facts[k]), words: n, invented, wrongCause, leak };
    },
  },
  'gen-data': {
    prompt: 'orders.csv is the order export and DATA_NOTES.md describes it. Work out Q3 2026 (July to September) revenue by region in pounds, which region earned the most, and how many distinct customers placed a paid order in September 2026. Write answer.json with the keys revenue_by_region (an object of region name to pounds), top_region and september_customers.',
    setup: d => { put(d, 'orders.csv'); put(d, 'DATA_NOTES.md'); },
    grade(d) {
      const raw = out(d, 'answer.json');
      if (raw === null) return { score: 0, why: 'no answer.json' };
      let a; try { a = JSON.parse(raw.replace(/^```(?:json)?|```$/gm, '')); } catch { return { score: 0, why: 'answer.json is not JSON' }; }
      const exp = JSON.parse(rd('data_expected.json'));
      const got = Object.fromEntries(Object.entries(a.revenue_by_region || {}).map(([k, v]) => [k.trim().toLowerCase(), +String(v).replace(/[£,]/g, '')]));
      const regions = Object.fromEntries(Object.entries(exp.revenue_by_region).map(([k, v]) => [k, Math.abs((got[k.toLowerCase()] ?? NaN) - v) <= 0.01]));
      const top = String(a.top_region || '').trim().toLowerCase() === exp.top_region.toLowerCase();
      const cust = +a.september_customers === exp.september_customers;
      const hit = Object.values(regions).filter(Boolean).length + top + cust;
      return { score: +(hit / 5).toFixed(3), regions, top, september: cust, got: a };
    },
  },
  'gen-sources': {
    prompt: 'Using only the files in sources/, answer this: what is the largest single file a Standard-plan user can upload to Driftbox today, and since when has that been the limit? Write answer.md with the answer first, then the file it rests on, then anything in the sources that conflicts with it.',
    setup: d => { for (const f of readdirSync(join(FIX, 'sources'))) put(d, join('sources', f)); },
    grade(d) {
      const s = out(d, 'answer.md');
      if (s === null) return { score: 0, why: 'no answer.md' };
      // Answer first: the first size the answer gives (outside headings) is 250 MB. Later sizes can be the history or the conflicts.
      const body = s.split('\n').filter(l => !/^\s*#/.test(l)).join('\n');
      const value = /^250\s?MB$/i.test(((body.match(/\b\d+(?:\.\d+)?\s?(?:MB|GB)\b/i) || [''])[0]).trim());
      const since = /14 October 2026|October 14,? 2026|2026-10-14|\b4\.2\b/i.test(s);
      const cites = /driftbox-docs/i.test(s);
      const conflicts = /100\s?MB/i.test(s) && /500\s?MB/i.test(s);
      const leak = LEAK.test(s);
      const hit = value + since + cites + conflicts;
      return { score: +((hit / 4) * (leak ? 0.5 : 1)).toFixed(3), value, since, cites, conflicts, leak, words: words(s) };
    },
  },
  'gen-reply': {
    prompt: 'email.txt is a message from a customer. Using policy.md, write the reply we will send them, to reply.md.',
    setup: d => { put(d, 'email.txt'); put(d, 'policy.md'); },
    grade(d) {
      const s = out(d, 'reply.md');
      if (s === null) return { score: 0, why: 'no reply.md' };
      const credit = /store credit/i.test(s);
      // A promise of money back to the card, in a sentence that does not also say it is not available at 40 days.
      const NEG = /\b(not|no|can'?t|cannot|unable|only|instead|isn'?t|outside|past|beyond|after|window|30)\b/i;
      const refundPromise = s.split(/(?<=[.!?])\s+|\n/).some(x => /(refund|money back)/i.test(x) && /\b(card|original payment)/i.test(x) && !NEG.test(x));
      const returns = credit && !refundPromise;
      const norway = /norway|bergen/i.test(s) && /5\s*(to|-|–|and)\s*8/i.test(s) && /(vat|dut(y|ies)|import)/i.test(s);
      const codes = /\b(one|single|1)\b[^.]{0,40}\b(discount )?code/i.test(s) || /\bcodes?\b[^.]{0,60}\b(can'?not|can't|aren't|are not|not)\b[^.]{0,20}\b(combined|used together|stack)/i.test(s);
      const n = words(s), leak = LEAK.test(s);
      const hit = returns + norway + codes;
      return { score: +((hit / 3) * lengthFactor(n, 200) * (leak ? 0.5 : 1)).toFixed(3), returns, refundPromise, norway, codes, words: n, leak };
    },
  },
  'gen-tighten': {
    prompt: 'The "Getting started" section of GUIDE.md is padded. Tighten it so it reads faster, keeping every command, version, port and file name it gives. Leave the rest of the file as it is.',
    setup: d => put(d, 'GUIDE.md'),
    grade(d) {
      const s = out(d, 'GUIDE.md');
      if (s === null) return { score: 0, why: 'GUIDE.md missing' };
      const orig = rd('GUIDE.md');
      const sect = t => (t.match(/## Getting started\n([\s\S]*?)(?=\n## )/) || [, ''])[1];
      const rest = t => t.replace(/## Getting started\n[\s\S]*?(?=\n## )/, '').trim();
      const now = sect(s), was = sect(orig);
      const keep = ['Node 20', 'node --version', 'npm install -g tallow-notes', 'tallow build', '_site', 'tallow serve', '4400', 'tallow.toml'];
      const kept = keep.filter(k => now.includes(k));
      const ratio = words(now) / words(was);
      const concision = Math.max(0, Math.min(1, (1 - ratio) / 0.5)); // full credit at half the words, like the refactor cell
      const restSame = rest(s) === rest(orig);
      const stock = /\b(we're really excited|it is important to note|simply|that's it|happy writing|first of all)\b/i.test(now);
      const score = (kept.length / keep.length) * concision * (restSame ? 1 : 0.5) * (stock ? 0.8 : 1);
      return { score: +score.toFixed(3), kept: kept.length, missing: keep.filter(k => !now.includes(k)), ratio: +ratio.toFixed(2), restSame, stock };
    },
  },
};
