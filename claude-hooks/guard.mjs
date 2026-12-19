// PreToolUse hook for Bash. Asks the user before a command that is hard to undo; allows everything else silently.
// It never blocks outright and never fails the tool call: any error means "no opinion".
//
// How it reads a command: the text is split into simple commands (quote-aware), wrappers such as sudo, env,
// xargs, `bash -c "..."`, eval and $( ) are opened up, and each rule looks at one command's words. Quoted
// text stays a single argument, so `grep "rm -rf" .` or `git commit -m "drop table"` is data, not a command.
// Coverage ideas from CC Safety Net's blocked-command list (see CREDITS.md); no code taken.
import { readFileSync } from 'node:fs';

const base = w => String(w ?? '').replace(/^.*\//, '');
const SHELLS = new Set(['sh', 'bash', 'zsh', 'dash', 'ksh', 'fish']);
const SQL_CLIENTS = /^(psql|mysql|mariadb|sqlite3|sqlcmd|duckdb|clickhouse(-client)?|cockroach|mongosh)$/;
const DOWNLOAD_TO_SHELL = 'this runs a downloaded script without reading it first';

// --- reading the command -------------------------------------------------------------------------------

// Index of the ')' that closes a '(' opened just before i (skips single-quoted text).
function closing(src, i) {
  for (let depth = 1; i < src.length; i++) {
    if (src[i] === "'") { const j = src.indexOf("'", i + 1); if (j < 0) break; i = j; }
    else if (src[i] === '(') depth++;
    else if (src[i] === ')' && --depth === 0) return i;
  }
  return src.length;
}
const tick = (src, i) => { const j = src.indexOf('`', i); return j < 0 ? src.length : j; };

// Split shell text into simple commands [{ argv, op, heredoc }], op being the operator after the command
// ('|' for a pipe). Code inside $( ), <( ) and backticks is collected in `nested` and checked too.
function parse(src) {
  const cmds = [], nested = [], heredocs = [];
  let cur = { argv: [], op: ';', heredoc: '' }, tok = null, last = '', fd = false, i = 0; // last char of tok; fd: tok is all digits
  const word = s => { fd = (tok === null || fd) && /^\d*$/.test(s); tok = (tok ?? '') + s; if (s) last = s.at(-1); };
  const endTok = () => { if (tok !== null) cur.argv.push(tok); tok = null; last = ''; };
  const endCmd = op => { endTok(); cur.op = op; if (cur.argv.length) cmds.push(cur); cur = { argv: [], op: ';', heredoc: '' }; };
  const substitution = (start, backtick) => { // start = index of '$', '<', '>' or '`'; returns the closing index
    const end = backtick ? tick(src, start + 1) : closing(src, start + 2);
    nested.push(src.slice(start + (backtick ? 1 : 2), end));
    return end;
  };
  while (i < src.length) {
    const c = src[i], next = src[i + 1];
    if (c === "'") {
      const j = src.indexOf("'", i + 1), e = j < 0 ? src.length : j;
      word(src.slice(i + 1, e)); i = e + 1;
    } else if (c === '"') {
      let j = i + 1, s = '';
      while (j < src.length && src[j] !== '"') {
        if (src[j] === '\\' && '$`"\\\n'.includes(src[j + 1])) { s += src[j + 1]; j += 2; }
        else if ((src[j] === '$' && src[j + 1] === '(') || src[j] === '`') { const e = substitution(j, src[j] === '`'); s += src.slice(j, e + 1); j = e + 1; }
        else s += src[j++];
      }
      word(s); i = j + 1;
    } else if (c === '\\') {
      if (next !== '\n') word(next ?? '');
      i += 2;
    } else if ('$<>'.includes(c) && next === '(') {
      const e = substitution(i, false); word(src.slice(i, e + 1)); i = e + 1;
    } else if (c === '`') {
      const e = substitution(i, true); word(src.slice(i, e + 1)); i = e + 1;
    } else if (c === '#' && tok === null) {
      const j = src.indexOf('\n', i); i = j < 0 ? src.length : j;
    } else if (c === '\n') {
      endCmd(';'); i++;
      for (const h of heredocs.splice(0)) { // the lines after a <<WORD line are its body, up to WORD
        while (i < src.length) {
          const j = src.indexOf('\n', i), e = j < 0 ? src.length : j, line = src.slice(i, e);
          i = e + 1;
          if (line.trim() === h.delim) break;
          h.cmd.heredoc += line + '\n';
        }
      }
    } else if (c === ' ' || c === '\t' || c === '\r') {
      endTok(); i++;
    } else if (c === '<' && next === '<' && src[i + 2] !== '<') {
      endTok(); i += 2;
      if (src[i] === '-') i++;
      while (src[i] === ' ' || src[i] === '\t') i++;
      const m = /^(['"]?)([\w.-]+)\1/.exec(src.slice(i));
      if (m) { heredocs.push({ delim: m[2], cmd: cur }); i += m[0].length; }
    } else if (c === '&' && (next === '>' || /[<>]/.test(last))) {
      word(c); i++; // &> and 2>&1 are redirects, not operators
    } else if ((c === '<' || c === '>') && tok !== null && !/[<>&]/.test(last) && !fd) {
      endTok(); word(c); i++; // `x>/dev/null`: the redirect is not part of the word before it (2>&1 keeps its fd)
    } else if ('|&;()'.includes(c)) {
      const op = ['&&', '||', '|&', ';;'].includes(c + next) ? c + next : c;
      endCmd(op === '|&' ? '|' : op); i += op.length;
    } else if ((c === '{' || c === '}') && tok === null && /^[\s;]?$/.test(next ?? '')) {
      endCmd(';'); i++;
    } else {
      word(c); i++;
    }
  }
  endCmd(';');
  return { cmds, nested };
}

// Wrappers that run the rest of their arguments as a command, with the short flags that take a value.
const WRAPPERS = { sudo: 'ugpChDRT', doas: 'uC', env: 'uCS', nice: 'n', ionice: 'cnp', timeout: 'sk', xargs: 'IinPLsdEa', nohup: '', time: '', exec: 'a', command: '', stdbuf: 'ioe' };
// Long options that take their value as the next word (`sudo --user root`); the `--user=root` form is one word already.
const LONG_VALUED = new Set(['--user', '--group', '--host', '--prompt', '--chdir', '--role', '--type', '--close-from', '--other-user', '--chroot', '--unset',
  '--split-string', '--adjustment', '--signal', '--kill-after', '--class', '--classdata', '--pid', '--arg-file', '--delimiter', '--max-args', '--max-procs',
  '--max-chars', '--process-slot-var', '--input', '--output', '--error']);
const RESERVED = new Set(['if', 'then', 'else', 'elif', 'do', 'while', 'until', '!']);
function unwrap(argv) {
  let a = argv, xargs = false;
  for (let n = 0; n < 10 && a.length; n++) {
    while (a.length && (/^[A-Za-z_]\w*=/.test(a[0]) || RESERVED.has(a[0]))) a = a.slice(1); // VAR=value cmd, then/do/! cmd
    const w = base(a[0]), takes = WRAPPERS[w];
    if (takes === undefined) break;
    if (w === 'xargs') xargs = true;
    let i = 1;
    while (i < a.length && a[i].startsWith('-')) {
      if (a[i] === '--') { i++; break; }
      i += (/^-[a-zA-Z]+$/.test(a[i]) && takes.includes(a[i].at(-1))) || LONG_VALUED.has(a[i]) ? 2 : 1; // -u root, -iu root, --user root
    }
    if (w === 'timeout') i++; // the duration
    a = a.slice(i);
  }
  return { argv: a, xargs };
}

// The script a shell runs from `-c`, or null.
function shellArg(argv) {
  for (let i = 1; i < argv.length; i++) {
    const t = argv[i];
    if (t === '-o' || t === '+o') { i++; continue; }
    if (/^-[a-zA-Z]*c[a-zA-Z]*$/.test(t)) return argv[i + 1] ?? '';
    if (!/^[-+]/.test(t)) return null; // a script file
  }
  return null;
}

// True when a shell or interpreter would read its program from stdin (`... | sh`, `... | python3 -`).
function runsStdin(argv) {
  const name = base(argv[0]).replace(/[\d.]+$/, '');
  if (!SHELLS.has(name) && !['python', 'perl', 'ruby', 'node'].includes(name)) return false;
  const inline = SHELLS.has(name) ? /^-[a-zA-Z]*c/ : /^-[a-zA-Z]*[cmeEp]|^--(eval|print)/;
  for (const t of argv.slice(1)) {
    if (t === '-' || t === '--') return true;
    if (inline.test(t) || !t.startsWith('-')) return false; // inline code or a script file
  }
  return true;
}

// --- rules ---------------------------------------------------------------------------------------------

const has = (words, ...flags) => words.some(t => flags.includes(t) || flags.some(f => f.endsWith('=') && t.startsWith(f)));
const short = (words, ch) => words.some(t => /^-[a-zA-Z]+$/.test(t) && t.includes(ch)); // -f inside a cluster such as -fd
const dryRun = words => has(words, '--dry-run', '--no-act') || short(words, 'n');

// Global options that take a value, so `git -C dir push` or `kubectl -n prod delete` finds the subcommand.
const GLOBAL = { git: ['-C', '-c', '--git-dir', '--work-tree', '--namespace'], docker: ['-H', '--host', '--context', '-c', '--config', '-l', '--log-level'], kubectl: ['-n', '--namespace', '--context', '--kubeconfig', '--cluster', '--user', '-s', '--server'],
  aws: ['--profile', '--region', '--endpoint-url', '--output', '--query'], gsutil: ['-o', '-h', '-u'], gcloud: ['--project', '--account', '--configuration'] };
function context(argv, xargs, cwd) {
  const name = base(argv[0]), args = argv.slice(1), valued = GLOBAL[name] ?? [];
  let i = 0;
  while (i < args.length && args[i].startsWith('-')) i += valued.includes(args[i]) ? 2 : 1;
  return { name, args, sub: args[i], rest: args.slice(i + 1), xargs, cwd };
}
const git = (c, sub) => c.name === 'git' && c.sub === sub;

// rm with a recursive flag whose target is a root (or a Windows drive), a top-level system folder, a home folder, the current
// folder, a bare glob, .git, or a bare variable (rm -rf "$DIR"/ becomes rm -rf / when DIR is empty);
// or a recursive rm fed by xargs or find -exec, whose targets are not known until it runs. After `cd /` (or another absolute
// folder) a relative target is read from there, so `cd / && rm -rf usr` is /usr; `cd build && rm -rf dist` stays relative.
const BARE_VAR = /^\$\{?\w+\}?\/?\*?$/;
const BROAD = new Set(['/', '/*', '~', '~/', '~/*', '$HOME', '$HOME/', '$HOME/*', '*', '.', './', './*', '..', '../', '.git', '.git/', './.git', '$(pwd)', '$(pwd)/']);
function dangerousRm(c) {
  if (c.name !== 'rm' || !(c.args.some(t => /^-[a-zA-Z]*[rR]/.test(t)) || has(c.args, '--recursive'))) return false;
  if (c.xargs) return true;
  const tidy = t => t.replace(/^(\.\/)+(?=.)/, '').replace(/(.)\/+$/, '$1'); // ./.git/ is .git, // is /
  const broad = t => BROAD.has(t) || BARE_VAR.test(t) || /^\/[^/*]+$/.test(t) || /^\/(home|Users)\/[^/*]+$/.test(t) || /^[A-Za-z]:[\\/]*$/.test(t);
  return c.args.map(tidy).some(broad)
    || (c.cwd != null && c.args.some(t => !/^[-/~$]/.test(t) && broad(tidy(c.cwd.replace(/\/+$/, '') + '/' + tidy(t)))));
}

// git checkout/restore/switch forms that overwrite uncommitted changes in the working tree.
function discards(c) {
  if (c.name !== 'git') return false;
  const r = c.rest, dash = r.indexOf('--');
  if (c.sub === 'checkout') return has(r, '-f', '--force', '.') || (dash >= 0 && dash < r.length - 1);
  if (c.sub === 'restore') return !(has(r, '--staged') || short(r, 'S')) || has(r, '--worktree') || short(r, 'W');
  if (c.sub === 'switch') return has(r, '-f', '--force', '--discard-changes');
  return false;
}

const worldWritable = t => /^[0-7]{1,2}[0-7][2367]$/.test(t) || /(^|,)[ugoa]*[ao][ugoa]*[+=][rwxXst]*w/.test(t);

const RULES = [
  [c => git(c, 'push') && (has(c.rest, '--force', '--force-with-lease', '--force-with-lease=') || short(c.rest, 'f') || c.rest.some(t => t.startsWith('+'))), 'a force push rewrites shared history'],
  [c => git(c, 'push') && has(c.rest, '--mirror'), 'git push --mirror overwrites and deletes refs on the remote'],
  [c => git(c, 'push') && (has(c.rest, '--delete', '-d', '--prune') || c.rest.some(t => /^:./.test(t))), 'this deletes a branch or tag on the remote'],
  [c => git(c, 'reset') && has(c.rest, '--hard'), 'git reset --hard throws away uncommitted work'],
  [c => git(c, 'clean') && (has(c.rest, '--force') || short(c.rest, 'f')) && !dryRun(c.rest), 'git clean -f deletes untracked files for good'],
  [discards, 'this overwrites uncommitted changes in the working tree'],
  [c => git(c, 'branch') && (short(c.rest, 'D') || ((has(c.rest, '--delete') || short(c.rest, 'd')) && (has(c.rest, '--force') || short(c.rest, 'f')))), 'git branch -D deletes a branch even if it is unmerged'],
  [c => git(c, 'stash') && ['clear', 'drop'].includes(c.rest[0]), 'this drops stashed work for good'],
  [c => git(c, 'tag') && has(c.rest, '-d', '--delete'), 'git tag -d deletes a tag'],
  [c => git(c, 'reflog') && ['expire', 'delete'].includes(c.rest[0]), 'this removes the reflog entries that recover lost commits'],
  [c => git(c, 'worktree') && c.rest[0] === 'remove' && (has(c.rest, '--force') || short(c.rest, 'f')), 'git worktree remove --force deletes uncommitted work in that worktree'],
  [dangerousRm, 'recursive delete of a root, system, home or whole working folder, of .git, or of paths read from input'],
  [c => c.name === 'find' && (has(c.args, '-delete') || c.args.some((t, i) => /^-(exec|execdir|ok|okdir)$/.test(t) && base(c.args[i + 1]) === 'rm')), 'find deletes every file it matches'],
  [c => c.name === 'rsync' && c.args.some(t => /^--del(ete)?(\b|$)/.test(t) || t === '--remove-source-files') && !dryRun(c.args), 'rsync --delete removes files at the destination'],
  [c => c.name === 'shred', 'shred destroys file contents for good'],
  [c => c.name === 'wipefs' && (has(c.args, '--all', '--offset') || short(c.args, 'a') || short(c.args, 'o')) && !dryRun(c.args), 'wipefs erases filesystem signatures'],
  [c => /^mkfs(\.\w+)?$/.test(c.name) || (c.name === 'dd' && c.args.some(t => /^of=\/dev\/(?!(null|zero|stdout|stderr|tty)$|fd\/)/.test(t))), 'this writes to a disk device'],
  [c => c.name === 'chmod' && (has(c.args, '--recursive') || short(c.args, 'R')) && c.args.some(worldWritable) && c.args.some(t => t.startsWith('/') && !t.startsWith('/tmp/')), 'recursive world-writable permissions on a system path'],
  [c => (c.name === 'docker' && ((c.sub === 'system' && c.rest[0] === 'prune') || (c.sub === 'volume' && ['rm', 'prune'].includes(c.rest[0])) || (c.sub === 'compose' && c.rest.includes('down') && has(c.rest, '-v', '--volumes'))))
    || (c.name === 'docker-compose' && c.sub === 'down' && has(c.rest, '-v', '--volumes')), 'this deletes Docker volumes or other Docker data'],
  [c => c.name === 'kubectl' && c.sub === 'delete' && (c.rest.some(t => /^(ns|namespaces?)(\/|$)/.test(t)) || has(c.rest, '--all', '--all-namespaces', '-A')), 'this deletes a whole namespace or every matching resource'],
  [c => (/^drop(db|user)$/.test(c.name) && !has(c.args, '--help', '--version', '-V', '-?')) || (c.name === 'mysqladmin' && c.args.includes('drop'))
    || (c.name === 'redis-cli' && c.args.some(t => /^flush(all|db)$/i.test(t))), 'this drops a database or user, or deletes every key'],
  [c => (c.name === 'aws' && c.sub === 's3' && ((c.rest[0] === 'rm' && has(c.rest, '--recursive')) || (c.rest[0] === 'rb' && has(c.rest, '--force'))))
    || (c.name === 'gsutil' && c.sub === 'rm' && (short(c.rest, 'r') || short(c.rest, 'R') || has(c.rest, '--recursive')))
    || (c.name === 'gcloud' && ((c.sub === 'storage' && c.rest[0] === 'rm' && (short(c.rest, 'r') || has(c.rest, '--recursive'))) || (c.sub === 'projects' && c.rest[0] === 'delete')))
    || (c.name === 'az' && c.sub === 'group' && c.rest[0] === 'delete') || (c.name === 'heroku' && c.sub === 'apps:destroy'), 'this deletes a cloud bucket, project, resource group or app'],
  [c => c.name === 'npm' && c.sub === 'unpublish' && !dryRun(c.rest), 'npm unpublish removes a published package version for everyone'],
  [c => /^(terraform|tofu|terragrunt)$/.test(c.name) && (c.sub === 'destroy' || (c.sub === 'apply' && has(c.rest, '-destroy', '--destroy'))), 'terraform destroy tears down real infrastructure'],
];

// The reason to ask about this shell text, or null. `fed` means the text runs once per input line or match
// (`xargs sh -c '...'`, `find -exec sh -c '...'`), so its paths are not known until it runs.
const MAX_DEPTH = 8;
function check(src, depth = 0, fed = false) {
  if (depth > MAX_DEPTH) return 'this command nests shells too deeply to check';
  const { cmds, nested } = parse(src);
  let cwd = null; // where an earlier `cd` went, when that is an absolute or home path
  for (let k = 0; k < cmds.length; k++) {
    const { argv, xargs } = unwrap(cmds[k].argv);
    if (!argv.length) continue;
    const name = base(argv[0]);
    if (name === 'cd') {
      const d = argv.slice(1).find(t => t === '-' || !t.startsWith('-')) ?? '~';
      cwd = /^([/~]|\$HOME\b)/.test(d) ? d : cwd != null && cwd.length < 1024 && !/^[-$]/.test(d) ? cwd + '/' + d : null;
      continue;
    }
    if (SHELLS.has(name) || ['eval', 'source', '.'].includes(name)) {
      if (argv.slice(1).some(t => /([$<]\(|`)\s*(curl|wget)\b/.test(t))) return DOWNLOAD_TO_SHELL;
      const code = name === 'eval' ? argv.slice(1).join(' ') : SHELLS.has(name) ? shellArg(argv) ?? (runsStdin(argv) ? cmds[k].heredoc : '') : '';
      const why = code && check(code, depth + 1, fed || xargs);
      if (why) return why;
    }
    if (name === 'find') for (let i = 1; i < argv.length; i++) { // find -exec sh -c '...' runs the script once per match
      if (!/^-(exec|execdir|ok|okdir)$/.test(argv[i])) continue;
      let end = i + 1;
      while (end < argv.length && argv[end] !== ';' && argv[end] !== '+') end++;
      const sub = unwrap(argv.slice(i + 1, end)).argv, script = SHELLS.has(base(sub[0])) && shellArg(sub), why = script && check(script, depth + 1, true);
      if (why) return why;
      i = end;
    }
    if (cmds[k].op === '|' && (name === 'curl' || name === 'wget') && cmds[k + 1] && runsStdin(unwrap(cmds[k + 1].argv).argv)) return DOWNLOAD_TO_SHELL;
    const c = context(argv, xargs || fed, cwd);
    for (const [test, why] of RULES) if (test(c)) return why;
  }
  // SQL is checked on the raw text (it may sit in -c, a heredoc or a pipe), but only when a SQL client runs.
  if (cmds.some(c => SQL_CLIENTS.test(base(unwrap(c.argv).argv[0]))) && /\bdrop\s+(table|database|schema)\b|\btruncate\s+(table\s+)?["`\w]|\.drop(Database)?\s*\(\s*\)/i.test(src)) return 'this destroys data';
  for (const code of nested) { const why = check(code, depth + 1, fed); if (why) return why; }
  return null;
}

try {
  const input = JSON.parse(readFileSync(0, 'utf8'));
  const why = check(String(input?.tool_input?.command ?? ''));
  if (why) {
    process.stdout.write(JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'ask',
        permissionDecisionReason: `crux guard: ${why}. Confirm only if the user asked for it.`,
      },
    }));
  }
} catch { /* no opinion */ }
process.exit(0);
