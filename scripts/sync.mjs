// Regenerates the always-on rules from the body of skills/crux/SKILL.md, the one source of the core text:
// rules/crux.md (Antigravity) and cursor-rules/crux.mdc (Cursor).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const skill = () => readFileSync(join(root, 'skills/crux/SKILL.md'), 'utf8');
export const coreBody = () => skill().split(/^---\n[\s\S]*?\n---\n/m).pop();
export const ruleText = () => `---\ntrigger: always_on\n---\n${coreBody()}`;
// The description line is copied as written (already quoted YAML) so the rule says what the skill says.
const descLine = () => skill().match(/^---\n[\s\S]*?^(description:.*)$/m)[1];
export const cursorRuleText = () => `---\n${descLine()}\nalwaysApply: true\n---\n${coreBody()}`;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const [file, text] of [['rules/crux.md', ruleText()], ['cursor-rules/crux.mdc', cursorRuleText()]]) {
    mkdirSync(join(root, dirname(file)), { recursive: true });
    writeFileSync(join(root, file), text);
    console.log(`wrote ${file}`);
  }
}
