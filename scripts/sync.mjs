// Regenerates rules/crux.md (the agy always-on rule) from the body of skills/crux/SKILL.md, the one source of the core text.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
export const coreBody = () => readFileSync(join(root, 'skills/crux/SKILL.md'), 'utf8').split(/^---\n[\s\S]*?\n---\n/m).pop();
export const ruleText = () => `---\ntrigger: always_on\n---\n${coreBody()}`;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  mkdirSync(join(root, 'rules'), { recursive: true });
  writeFileSync(join(root, 'rules/crux.md'), ruleText());
  console.log('wrote rules/crux.md');
}
