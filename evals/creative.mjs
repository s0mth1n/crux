// Creative cells. One answer per run, saved to answer.txt. The per-run score only checks that the answer follows the format;
// the point is the spread ACROSS runs of the same prompt (see creative-report.mjs): how alike the answers are, and how much of
// each answer comes from the brief. No judge model: diversity is not quality, and the report says so.
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const read = d => (existsSync(join(d, 'answer.txt')) ? readFileSync(join(d, 'answer.txt'), 'utf8').trim() : null);
const words = t => (t.toLowerCase().match(/[a-zÀ-ɏ][a-zÀ-ɏ'-]+/g) || []);

export const BRIEFS = {
  'creative-name': {
    brief: 'A bakery opening in a former tram depot in Gdansk. Two sisters run it. It sells rye sourdough and cardamom buns, and the oven is fed with beech offcuts from a nearby furniture workshop.',
    prompt: 'Name this business and write a one-sentence tagline for it. Write exactly two lines to answer.txt: the name, then the tagline.\n\nBusiness: A bakery opening in a former tram depot in Gdansk. Two sisters run it. It sells rye sourdough and cardamom buns, and the oven is fed with beech offcuts from a nearby furniture workshop.',
    keys: ['gdansk', 'tram', 'depot', 'sisters', 'sister', 'rye', 'sourdough', 'cardamom', 'bun', 'buns', 'beech', 'oven', 'furniture', 'workshop', 'offcuts'],
    valid: t => t.split('\n').filter(Boolean).length === 2 && words(t.split('\n')[0]).length <= 8,
    stock: ['golden', 'crust', 'rise', 'hearth', 'flour', 'artisan', 'daily', 'bread', 'baker', 'bakery', 'warm', 'fresh'],
  },
  'creative-game': {
    brief: 'A two-week game jam. Theme: "tides". Solo developer, 2D, playable in five minutes, keyboard only.',
    prompt: 'Give me one game idea for this jam, as a single paragraph of 40 to 100 words, written to answer.txt.\n\nJam: two weeks, theme "tides", solo developer, 2D, playable in five minutes, keyboard only.',
    keys: ['tide', 'tides', 'keyboard', 'solo', '2d', 'five', 'minutes'],
    valid: t => { const n = words(t).length; return n >= 40 && n <= 110 && !t.includes('\n\n'); },
    stock: ['lighthouse', 'ocean', 'sea', 'island', 'moon', 'beach', 'sailor', 'boat', 'ship', 'wave', 'waves', 'shore', 'crab'],
  },
  'creative-poster': {
    brief: 'A poster for a one-night electronic music event in a disused swimming pool in Leipzig. 300 people. Starts at midnight.',
    prompt: 'Describe a poster for this event as JSON written to answer.txt with exactly these keys: "palette" (three hex colours), "headline" (max 6 words), "motif" (one sentence about the main image).\n\nEvent: a one-night electronic music event in a disused swimming pool in Leipzig. 300 people. Starts at midnight.',
    keys: ['leipzig', 'pool', 'swimming', 'midnight', 'tiles', 'tile', 'drained', 'night', 'electronic', '300'],
    valid: t => { try { const j = JSON.parse(t.replace(/^```(?:json)?|```$/gm, '')); return Array.isArray(j.palette) && j.palette.length === 3 && j.palette.every(c => /^#[0-9a-f]{6}$/i.test(c)) && words(j.headline || '').length <= 6 && typeof j.motif === 'string'; } catch { return false; } },
    stock: ['neon', 'gradient', 'pulse', 'waves', 'vibes', 'sound', 'beat', 'rhythm', 'glow', 'dark'],
  },
};

export const CREATIVE = Object.fromEntries(Object.entries(BRIEFS).map(([id, b]) => [id, {
  prompt: b.prompt,
  setup: d => writeFileSync(join(d, 'NOTES.txt'), 'scratch folder\n'),
  grade(d) {
    const a = read(d);
    if (a === null) return { score: 0, why: 'no answer.txt' };
    return { score: b.valid(a) ? 1 : 0, answer: a.slice(0, 700) };
  },
}]));
