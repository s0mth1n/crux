// PreToolUse hook for Bash. Asks the user before a command that is hard to undo; allows everything else silently.
// It never blocks outright and never fails the tool call: any error means "no opinion".
//
// How it reads a command: the text is split into simple commands (quote-aware), wrappers such as sudo, env,
// xargs, `bash -c "..."`, eval and $( ) are opened up, and each rule looks at one command's words. Quoted
// text stays a single argument, so `grep "rm -rf" .` or `git commit -m "drop table"` is data, not a command.
// Interpreter one-liners (python -c, perl -e, node -e) are read for the shell commands they run and the folders they
// delete; `docker exec` and `kubectl exec` commands are checked as if run here. Recursive deletes also ask on nested
// system folders (/etc/nginx) and top-level home folders (~/Documents), except inside the hook input's cwd.
// Coverage ideas from CC Safety Net (see CREDITS.md); no code taken.
import { readFileSync } from 'node:fs';

const base = w => String(w ?? '').replace(/^.*\//, '');
const SHELLS = new Set(['sh', 'bash', 'zsh', 'dash', 'ksh', 'fish']);
const SQL_CLIENTS = /^(psql|mysql|mariadb|sqlite3|sqlcmd|duckdb|clickhouse(-client)?|cockroach|mongosh)$/;
const DOWNLOAD_TO_SHELL = 'this runs a downloaded script without reading it first';
const INTERPRETERS = /^(python[\d.]*|pypy3?|perl|ruby|node(js)?|bun)$/;
let BASE = null; // the hook input's cwd: where relative paths start, and where deletes of system or home subfolders are fine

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
const WRAPPERS = { sudo: 'ugpChDRT', doas: 'uC', env: 'uCS', nice: 'n', ionice: 'cnp', timeout: 'sk', xargs: 'IinPLsdEa', parallel: 'jadEISnNLs', nohup: '', time: '', exec: 'a', command: '', stdbuf: 'ioe' };
// Long options that take their value as the next word (`sudo --user root`); the `--user=root` form is one word already.
const LONG_VALUED = new Set(['--user', '--group', '--host', '--prompt', '--chdir', '--role', '--type', '--close-from', '--other-user', '--chroot', '--unset',
  '--split-string', '--adjustment', '--signal', '--kill-after', '--class', '--classdata', '--pid', '--arg-file', '--delimiter', '--max-args', '--max-procs',
  '--max-chars', '--process-slot-var', '--input', '--output', '--error', '--jobs', '--sshlogin', '--colsep', '--joblog']);
const RESERVED = new Set(['if', 'then', 'else', 'elif', 'do', 'while', 'until', '!']);
function unwrap(argv) {
  let a = argv, xargs = false;
  for (let n = 0; n < 10 && a.length; n++) {
    while (a.length && (/^[A-Za-z_]\w*=/.test(a[0]) || RESERVED.has(a[0]))) a = a.slice(1); // VAR=value cmd, then/do/! cmd
    const w = base(a[0]), takes = WRAPPERS[w];
    if (takes === undefined) break;
    if (w === 'xargs' || w === 'parallel') xargs = true; // both run the command once per input line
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

// The program an interpreter runs from -c / -e / --eval, or from a heredoc on stdin; null for a script file.
function inlineCode(argv, heredoc) {
  const name = base(argv[0]), flag = /^py/.test(name) ? /^-[a-zA-Z]*c$/ : name.startsWith('node') ? /^-[a-zA-Z]*[ep]$|^--(eval|print)$/ : /^-[a-zA-Z]*[eE]$|^--eval$/;
  for (let i = 1; i < argv.length; i++) {
    if (flag.test(argv[i])) return argv[i + 1] ?? '';
    const m = /^--(eval|print)=([^]*)$/.exec(argv[i]);
    if (m) return m[2];
    if (!argv[i].startsWith('-')) return null;
  }
  return runsStdin(argv) ? heredoc : null;
}

// The arguments of a call whose '(' ends just before i: every string literal in them, and the text of the first one.
// Reads at most 4 KB, so a pathological program cannot make this slow.
const LITERAL = /(['"`])((?:\\.|(?!\1)[^\\])*)\1/g;
function callArgs(code, i) {
  const start = i, end = Math.min(code.length, i + 4096), lits = [];
  let depth = 1, first = null;
  for (; i < end; i++) {
    const ch = code[i];
    if (ch === '"' || ch === "'" || ch === '`') {
      let j = i + 1, s = '';
      while (j < end && code[j] !== ch) { if (code[j] === '\\') j++; s += code[j++] ?? ''; }
      lits.push(s); i = j;
    } else if ('([{'.includes(ch)) depth++;
    else if (')]}'.includes(ch) && --depth === 0) break;
    else if (ch === ',' && depth === 1 && first === null) first = code.slice(start, i);
  }
  return { lits, first: first ?? code.slice(start, i) };
}

// Calls that hand a string to the shell or run a program, and calls that delete a folder tree.
const RUNS = /\b(system|popen|spawn(Sync)?|exec(Sync|FileSync|File|[lv]p?e?)?|check_output|check_call|call|run|Popen|getoutput|getstatusoutput)\s*\(/g;
const DELETES = /(\b(rmtree|rmSync|rmdirSync|rm_rf|rm_r|remove_tree|rimraf(\.sync)?|removedirs)|\.rmdir|\.rm)\s*\(/g;
const HOME_EXPR = /expanduser|homedir|Path\.home|Dir\.home|\b(HOME|USERPROFILE)\b/;
// The reason to ask about an interpreter one-liner: a command it runs (`os.system('rm -rf ~')`) is checked like any other,
// and a tree delete of a literal or home path (`shutil.rmtree('/')`, `fs.rmSync(process.env.HOME)`) is checked as `rm -rf <path>`.
function checkCode(code, depth, fed) {
  let n = 0;
  for (const m of code.matchAll(RUNS)) {
    if (++n > 64) break;
    const { lits } = callArgs(code, m.index + m[0].length), why = lits.length && check(lits.join(' '), depth + 1, fed);
    if (why) return why;
  }
  for (const m of code.matchAll(DELETES)) {
    if (++n > 128) break;
    const { first } = callArgs(code, m.index + m[0].length), home = HOME_EXPR.test(first);
    const parts = [...first.matchAll(LITERAL)].map(l => l[2]).filter(t => !(home && /^(HOME|USERPROFILE)$/.test(t))).map(t => home ? t.replace(/^~\/?/, '') : t).filter(Boolean);
    const target = (home ? ['~', ...parts] : parts).join('/').replace(/'/g, '');
    const why = target && check(`rm -rf '${target}'`, depth + 1, fed);
    if (why) return why;
  }
  return null;
}

// Files a curl or wget command saves: -o/-O FILE, the URL's own name (curl -O, wget with no -O), or a `> FILE` redirect.
function savedFiles(name, argv, redirected) {
  const out = [...redirected], url = argv.find(t => /^(https?|ftp):\/\//.test(t));
  let named = false;
  for (let i = 1; i < argv.length; i++) {
    const t = argv[i], m = name === 'curl' ? /^(?:-[a-zA-Z]*o|--output=)([^]+)$/.exec(t) : /^(?:-[a-zA-Z]*O|--output-document=)([^]+)$/.exec(t);
    if (name === 'curl' ? /^-[a-zA-Z]*o$/.test(t) || t === '--output' : /^-[a-zA-Z]*O$/.test(t) || t === '--output-document') { out.push(argv[++i] ?? ''); named = true; }
    else if (m) { out.push(m[1]); named = true; }
  }
  if (url && (name === 'wget' ? !named : short(argv.slice(1), 'O') || argv.includes('--remote-name'))) out.push(url.replace(/[?#].*$/, ''));
  return out.filter(f => f && f !== '-' && f !== '/dev/null').map(base);
}

// The script file a shell or interpreter runs (`bash i.sh`, `python3 i.py`, `. i.sh`, `./i.sh`), or null.
function scriptFile(argv) {
  const name = base(argv[0]);
  if (name === 'source' || name === '.') return argv[1] ?? null;
  if (SHELLS.has(name) || INTERPRETERS.test(name)) {
    if (SHELLS.has(name) ? shellArg(argv) !== null : inlineCode(argv, '') !== null) return null;
    return argv.slice(1).find(t => !t.startsWith('-')) ?? null;
  }
  return argv[0].includes('/') ? argv[0] : null;
}

// Targets of the output redirects in a command's words (`> f`, `>>f`, `2> f`, `&> f`); `2>&1` is not one.
function redirects(raw) {
  const out = [];
  for (let i = 0; i < raw.length; i++) {
    const m = /^(\d*|&)>>?([^]*)$/.exec(raw[i]);
    if (m && !m[2].startsWith('&')) out.push(m[2] || raw[++i] || '');
  }
  return out;
}

// The command that `docker exec`, `podman exec`, `docker compose exec` or `kubectl exec ... --` runs in a container, or null.
const EXEC_VALUED = new Set(['-e', '-u', '-w', '--env', '--env-file', '--user', '--workdir', '--detach-keys', '--index']);
function execInner(c) {
  if (c.name === 'kubectl') { const d = c.rest.indexOf('--'); return c.sub === 'exec' && d >= 0 ? c.rest.slice(d + 1) : null; }
  const compose = c.name === 'docker-compose' || ((c.name === 'docker' || c.name === 'podman') && c.sub === 'compose');
  let r = (c.name === 'docker' || c.name === 'podman') && c.sub === 'exec' ? c.rest : compose ? (c.name === 'docker-compose' ? [c.sub, ...c.rest] : c.rest) : null;
  if (compose) { const k = r.indexOf('exec'); r = k >= 0 ? r.slice(k + 1) : null; }
  if (!r) return null;
  let i = 0;
  while (i < r.length && r[i].startsWith('-')) i += EXEC_VALUED.has(r[i]) ? 2 : 1;
  return r.slice(i + 1); // past the container or service name
}
const quote = words => words.map(w => "'" + w.replace(/'/g, "'\\''") + "'").join(' ');

// --- rules ---------------------------------------------------------------------------------------------

const has = (words, ...flags) => words.some(t => flags.includes(t) || flags.some(f => f.endsWith('=') && t.startsWith(f)));
const short = (words, ch) => words.some(t => /^-[a-zA-Z]+$/.test(t) && t.includes(ch)); // -f inside a cluster such as -fd
const dryRun = words => has(words, '--dry-run', '--no-act') || short(words, 'n');

// Global options that take a value, so `git -C dir push` or `kubectl -n prod delete` finds the subcommand.
const GLOBAL = { git: ['-C', '-c', '--git-dir', '--work-tree', '--namespace'], docker: ['-H', '--host', '--context', '-c', '--config', '-l', '--log-level'], kubectl: ['-n', '--namespace', '--context', '--kubeconfig', '--cluster', '--user', '-s', '--server'],
  aws: ['--profile', '--region', '--endpoint-url', '--output', '--query'], gsutil: ['-o', '-h', '-u'], gcloud: ['--project', '--account', '--configuration'] };
function context(argv, xargs, cwd, redirected) {
  const name = base(argv[0]), args = argv.slice(1), valued = GLOBAL[name] ?? [];
  let i = 0;
  while (i < args.length && args[i].startsWith('-')) i += valued.includes(args[i]) ? 2 : 1;
  return { name, args, sub: args[i], rest: args.slice(i + 1), xargs, cwd, redirected };
}
const git = (c, sub) => c.name === 'git' && c.sub === sub;

// rm with a recursive flag whose target is a root (or a Windows drive), a top-level system folder, a home folder, the current
// folder, a bare glob, .git, or a bare variable (rm -rf "$DIR"/ becomes rm -rf / when DIR is empty); a folder inside a system
// folder (/etc/nginx, /usr/local/lib) or directly in a home folder (~/Documents, $HOME/.config), unless it is inside the hook
// input's cwd; or a recursive rm fed by xargs or find -exec, whose targets are not known until it runs. A relative target is read
// from the cwd (the hook input's, or where an absolute `cd` went), so `cd / && rm -rf usr` is /usr and `rm -rf ../other` from
// /home/u/proj is /home/u/other; with no known cwd it stays relative.
const BARE_VAR = /^\$\{?\w+\}?\/?\*?$/;
const BROAD = new Set(['/', '/*', '~', '~/*', '$HOME', '$HOME/*', '*', '.', './*', '..', '.git', '$(pwd)']);
const HOME_DIR = /^(~|\$\{?HOME\}?|\/home\/[^/]+|\/Users\/[^/]+|\/root)$/;
const SYSTEM = /^\/(usr|etc|bin|sbin|lib(32|64|x32)?|boot|opt|srv|sys|proc|dev|System|Library|Applications|var(?!\/(tmp|folders|www)(\/|$))|private\/(etc|var(?!\/(tmp|folders)(\/|$))))\/./;
const HOME = (process.env.HOME ?? '').replace(/\/+$/, '');
// Collapses //, . and .. so ./.git/ is .git, // is /, build/.. is . and /home/u/proj/../x is /home/u/x.
function resolve(p) {
  const out = [];
  for (const s of p.split('/')) {
    if (s === '.' || (s === '' && out.length)) continue;
    const top = out.at(-1);
    if (s !== '..' || top === undefined || top === '..' || HOME_DIR.test(top)) out.push(s);
    else if (top !== '') out.pop(); // /.. is /
  }
  return out.length === 1 && out[0] === '' ? '/' : out.join('/') || '.';
}
const isHome = p => HOME_DIR.test(p) || (HOME !== '' && p === HOME);
const broad = t => BROAD.has(t) || BARE_VAR.test(t) || /^\/[^/*]+$/.test(t) || /^\/(home|Users)\/[^/*]+$/.test(t) || /^[A-Za-z]:[\\/]*$/.test(t);
const deep = p => SYSTEM.test(p) || (p.includes('/') && isHome(p.replace(/\/[^/]*$/, '')));
function inside(p, dir) { // dir is the hook input's cwd, and neither a root, a top-level folder nor a home folder
  if (dir == null) return false;
  const d = resolve(dir), full = HOME ? p.replace(/^(~|\$\{?HOME\}?)(?=\/|$)/, HOME) : p;
  return !broad(d) && !isHome(d) && full.startsWith(d + '/');
}
function dangerousRm(c) {
  if (c.name !== 'rm' || !(c.args.some(t => /^-[a-zA-Z]*[rR]/.test(t)) || has(c.args, '--recursive'))) return false;
  if (c.xargs) return true;
  const risky = p => broad(p) || (deep(p) && !inside(p, BASE));
  return c.args.some(t => !t.startsWith('-') && risky(resolve(t)))
    || (c.cwd != null && c.args.some(t => !/^[-/~$]/.test(t) && risky(resolve(c.cwd + '/' + t))));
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

// curl or wget arguments that upload a file: -d @f, --data-binary @f, -F name=@f, -T f, --post-file=f.
function sentFiles(c) {
  const out = [], a = c.args;
  for (let i = 0; i < a.length; i++) {
    let flag = a[i], v;
    const m = /^(--[\w-]+)=([^]*)$/.exec(flag) || /^-[a-zA-Z]*?([dFT])([^]+)$/.exec(flag); // --data=@f, -d@f, -sd@f
    if (m) [, flag, v] = m[1].startsWith('--') ? m : [, '-' + m[1], m[2]];
    else if (/^-[a-zA-Z]*[dFT]$|^--(data(-binary|-urlencode|-ascii)?|json|form|upload-file|post-file|body-file)$/.test(flag)) { v = a[++i] ?? ''; flag = flag.length > 2 && !flag.startsWith('--') ? '-' + flag.at(-1) : flag; }
    else continue;
    if (flag === '-F' || flag === '--form') { const f = /=[@<]([^;]*)/.exec(v); if (f) out.push(f[1]); }
    else if (['-T', '--upload-file', '--post-file', '--body-file'].includes(flag)) out.push(v);
    else if (flag === '--data-urlencode') { const f = /@([^]*)$/.exec(v); if (f) out.push(f[1]); }
    else if (/^(-d|--data|--data-binary|--data-ascii|--json)$/.test(flag) && v.startsWith('@')) out.push(v.slice(1));
  }
  return out;
}
const SECRET = /(^|\/)(\.env(\.(?!(example|sample|template|dist)$)[\w.-]+)?|\.netrc|\.npmrc|\.pypirc|\.git-credentials|id_(rsa|dsa|ecdsa|ed25519)|credentials|[\w.-]+\.(pem|key|p12|pfx))$|(^|\/)\.(ssh|aws|gnupg|kube)\/(?!.*\.pub$)/;
// Block devices; /dev/null, /dev/tty and the like are fine to write to.
const DISK = /^\/dev\/(sd[a-z]|hd[a-z]|vd[a-z]|xvd[a-z]|nvme\d|mmcblk\d|r?disk\d|disk\/by-|md\d|dm-\d|mapper\/|loop\d)/;
const METADATA = /169\.254\.169\.254|169\.254\.170\.2|metadata\.google\.internal|metadata\.azure\.com|100\.100\.100\.200|fd00:ec2::254/i;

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
  [c => /^(mkfs(\.\w+)?|mke2fs|mkdosfs|mkntfs|newfs(_\w+)?)$/.test(c.name) || (c.name === 'dd' && c.args.some(t => /^of=\/dev\/(?!(null|zero|stdout|stderr|tty)$|fd\/)/.test(t)))
    || c.redirected.some(t => DISK.test(t)) || ((c.name === 'tee' || c.name === 'cp') && c.args.some(t => DISK.test(t))), 'this writes to a disk device'],
  [c => (c.name === 'sgdisk' && !has(c.args, '-P', '--pretend') && (c.args.some(t => /^-[a-zA-Z]*[ZzondNgm]/.test(t) && !t.startsWith('--'))
      || has(c.args, '--zap-all', '--zap', '--clear', '--new', '--new=', '--delete', '--delete=', '--largest-new', '--largest-new=', '--mbrtogpt', '--gpttombr', '--gpttombr=', '--load-backup', '--load-backup=')))
    || (c.name === 'parted' && c.args.some(t => /^(mklabel|mktable|mkpart|mkpartfs|rm|resizepart|resize|move|rescue|set|toggle|name)$/.test(t)))
    || (/^[sc]?fdisk$/.test(c.name) && c.args.some(t => DISK.test(t)) && !has(c.args, '-l', '--list', '-d', '--dump', '-s', '--show-size', '-J', '--json', '-V', '--verify', '-g', '--show-geometry', '-F', '--list-free', '-h', '--help'))
    || (c.name === 'diskutil' && (/^(erase(Disk|Volume)|partitionDisk|zeroDisk|randomDisk|secureErase|reformat|splitPartition|mergePartitions)$/i.test(c.sub ?? '') || (c.sub === 'apfs' && /^(delete|erase)/i.test(c.rest[0] ?? '')))),
    'this erases or repartitions a disk'],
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
  [c => (c.name === 'curl' || c.name === 'wget') && sentFiles(c).some(f => SECRET.test(f)), 'this uploads a file of keys or credentials to another host'],
  [c => /^(curl|wget|http|https|xh|aria2c|nc|ncat|socat)$/.test(c.name) && c.args.some(t => METADATA.test(t)), "this reads the cloud metadata service, which hands out this machine's credentials"],
  [c => /^(terraform|tofu|terragrunt)$/.test(c.name) && (c.sub === 'destroy' || (c.sub === 'apply' && has(c.rest, '-destroy', '--destroy'))), 'terraform destroy tears down real infrastructure'],
];

// The reason to ask about this shell text, or null. `fed` means the text runs once per input line or match
// (`xargs sh -c '...'`, `find -exec sh -c '...'`), so its paths are not known until it runs.
const MAX_DEPTH = 8;
function check(src, depth = 0, fed = false) {
  if (depth > MAX_DEPTH) return 'this command nests shells too deeply to check';
  const { cmds, nested } = parse(src);
  let cwd = BASE; // the hook input's cwd, or where an earlier `cd` went when that is an absolute or home path
  const downloaded = new Set(); // names of files that curl or wget saved earlier in this text
  for (let k = 0; k < cmds.length; k++) {
    const { argv, xargs } = unwrap(cmds[k].argv);
    if (!argv.length) continue;
    const name = base(argv[0]), redirected = redirects(cmds[k].argv);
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
    if (INTERPRETERS.test(name)) { // python -c, perl -e, node -e
      const code = inlineCode(argv, cmds[k].heredoc), why = code && checkCode(code, depth, fed || xargs);
      if (why) return why;
    }
    if (xargs && /\s/.test(argv[0])) { const why = check(argv[0], depth + 1, true); if (why) return why; } // parallel 'rm -rf {}'
    if (name === 'curl' || name === 'wget') {
      if (cmds[k].op === '|' && cmds[k + 1] && runsStdin(unwrap(cmds[k + 1].argv).argv)) return DOWNLOAD_TO_SHELL;
      for (const f of savedFiles(name, argv, redirected)) downloaded.add(f);
    } else if (downloaded.size) { const f = scriptFile(argv); if (f && downloaded.has(base(f))) return DOWNLOAD_TO_SHELL; }
    const c = context(argv, xargs || fed, cwd, redirected);
    for (const [test, why] of RULES) if (test(c)) return why;
    const inner = execInner(c), why = inner?.length && check(quote(inner), depth + 1, fed);
    if (why) return why;
  }
  // SQL is checked on the raw text (it may sit in -c, a heredoc or a pipe), but only when a SQL client runs.
  if (cmds.some(c => SQL_CLIENTS.test(base(unwrap(c.argv).argv[0]))) && /\bdrop\s+(table|database|schema)\b|\btruncate\s+(table\s+)?["`\w]|\.drop(Database)?\s*\(\s*\)/i.test(src)) return 'this destroys data';
  for (const code of nested) { const why = check(code, depth + 1, fed); if (why) return why; }
  return null;
}

try {
  const input = JSON.parse(readFileSync(0, 'utf8'));
  if (typeof input?.cwd === 'string' && input.cwd.startsWith('/')) BASE = input.cwd.replace(/(.)\/+$/, '$1');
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
