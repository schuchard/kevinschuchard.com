#!/usr/bin/env node
// .codex/deny-guard.mjs: the Codex side of permissions.deny in .claude/settings.json.
//
// Codex prefix rules (.codex/rules/default.rules) cannot hold a Claude deny with a
// wildcard in the middle (`Bash(git push * --force*)`), a Read() deny or an Edit()
// deny. This PreToolUse hook reads the same deny list and refuses those calls. There
// is one list: .claude/settings.json. Do not copy rules into this file.
//
//   Bash(<pattern>)  A shell command, or one part of a compound command, matches
//                    the pattern. `*` matches any text.
//   Read(<glob>)     A shell command names a file that matches the glob. Codex has
//                    no read tool: it reads files with shell commands.
//   Edit(<glob>)     An apply_patch call changes a file that matches the glob, or a
//                    shell command that can write names one.
//
// Globs use the Claude forms: `/path` is from the project root, `**/name` is at any
// depth, `~/path` is from the home folder, `//path` is an absolute path.
//
// It FAILS CLOSED: if it cannot read its input or the deny list, it refuses the call.
// Exit 2 with the reason on stderr refuses the call.
// Source: https://learn.chatgpt.com/docs/hooks
//
// A test of the parsing is not a test of Codex. Codex runs project hooks only in a
// trusted project, after a person approves each hook in /hooks.
import { readFileSync } from 'node:fs'
import { dirname, isAbsolute, join, relative, resolve } from 'node:path'
import { homedir } from 'node:os'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')

/** Claude glob to a RegExp for a path relative to ROOT (or absolute). */
export function globToRegExp(glob, root = ROOT) {
  let g = glob
  let anchored = true
  if (g.startsWith('//')) g = g.slice(1)
  else if (g.startsWith('~/')) g = join(homedir(), g.slice(2))
  else if (g.startsWith('/')) g = join(root, g.slice(1))
  else if (g.startsWith('**/')) anchored = false
  else g = join(root, g)
  let re = ''
  for (let i = 0; i < g.length; i++) {
    const c = g[i]
    if (c === '*' && g[i + 1] === '*') {
      if (g[i + 2] === '/') {
        re += '(?:.*/)?'
        i += 2
      } else {
        re += '.*'
        i += 1
      }
    } else if (c === '*') re += '[^/]*'
    else if (c === '?') re += '[^/]'
    else re += c.replace(/[.+^${}()|[\]\\]/g, '\\$&')
  }
  return new RegExp(anchored ? `^${re}$` : `(?:^|/)${re}$`)
}

/** Claude Bash() pattern to a RegExp for one simple command. */
export function commandToRegExp(pattern) {
  const p = pattern.trim().replace(/\s+/g, ' ')
  // `git push *` also matches `git push` (Claude: a trailing ` *` is optional).
  const body = p
    .split('*')
    .map((s) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
    .join('.*')
    .replace(/ \.\*$/, '(?: .*)?')
  return new RegExp(`^${body}$`)
}

/** The deny list, grouped by kind. */
export function loadDeny(root = ROOT) {
  const settings = JSON.parse(readFileSync(join(root, '.claude', 'settings.json'), 'utf8'))
  const out = { bash: [], read: [], edit: [] }
  for (const rule of settings?.permissions?.deny ?? []) {
    const m = /^(Bash|Read|Edit|Write)\((.*)\)$/.exec(rule)
    if (!m) continue
    if (m[1] === 'Bash') out.bash.push({ rule, re: commandToRegExp(m[2]) })
    else
      (m[1] === 'Read' ? out.read : out.edit).push({
        rule,
        re: globToRegExp(m[2], root),
      })
  }
  return out
}

/** Split a shell command into simple commands. Approximate: not a shell parser. */
export function simpleCommands(command) {
  const parts = command
    .replace(/\\\n/g, ' ')
    .split(/&&|\|\||[;|\n`]|(?<![>&])&(?![&>])|\$\(|\)/)
    .map((s) => s.trim().replace(/\s+/g, ' '))
    .filter(Boolean)
  const out = []
  for (let part of parts) {
    // Leading `VAR=value`, and wrappers that run the rest as a command.
    for (;;) {
      const next = part
        .replace(/^[A-Za-z_][A-Za-z0-9_]*=("[^"]*"|'[^']*'|\S*) +/, '')
        .replace(/^(sudo|env|command|exec|nohup|time|xargs)( -\S+)* +/, '')
      if (next === part) break
      part = next
    }
    // bash -c '...' / sh -lc "...": check the inner command too.
    const inner = /^(?:ba|z)?sh (?:-\w+ )*-\w*c\w* (?:'([^']*)'|"([^"]*)")/.exec(part)
    if (inner) out.push(...simpleCommands(inner.slice(1).join(''))) // one group is undefined
    out.push(part.replace(/["']/g, ''))
  }
  return out
}

/** Path-like words in a shell command, as absolute paths. */
export function commandPaths(command, cwd) {
  return command
    .split(/\s+/)
    .map((w) => w.replace(/^[<>&\d]*>+|^<+|^["']|["';)]+$/g, ''))
    .filter((w) => w && !w.startsWith('-') && !/^[a-z]+:\/\//i.test(w))
    .map((w) => (w.startsWith('~/') ? join(homedir(), w.slice(2)) : resolve(cwd, w)))
}

/** Every file that a patch changes, from its header lines. */
export function patchPaths(text, cwd) {
  const re = /^\*\*\* (?:Update File|Add File|Delete File|Move to): (.+)$/gm
  return [...text.matchAll(re)].map((m) => resolve(cwd, m[1].trim()))
}

const WRITES = /(^|[^<])>|\b(tee|sed -i|perl -i|mv|cp|rm|truncate|touch|install|ln|chmod|dd)\b/

/** All string values in a tool input, at any depth. */
function strings(value, out = []) {
  if (typeof value === 'string') out.push(value)
  else if (Array.isArray(value)) value.forEach((v) => strings(v, out))
  else if (value && typeof value === 'object') Object.values(value).forEach((v) => strings(v, out))
  return out
}

/** The reason to refuse a tool call, or null to let it run. */
export function refusal(input, deny, root = ROOT) {
  const tool = String(input?.tool_name ?? '')
  const cwd = typeof input?.cwd === 'string' ? input.cwd : root
  const texts = strings(input?.tool_input ?? {})
  const rel = (p) => (isAbsolute(p) ? relative(root, p) : p)
  const hit = (rules, paths) => {
    for (const p of paths)
      for (const r of rules)
        if (r.re.test(p) || r.re.test(rel(p))) return `${r.rule} matches ${rel(p)}`
    return null
  }

  const patch = texts.find((t) => t.includes('*** Begin Patch'))
  if (patch) {
    const why = hit(deny.edit, patchPaths(patch, cwd))
    if (why) return `the patch changes a protected file (${why})`
  } else if (/apply_patch/i.test(tool)) {
    return 'apply_patch call with no readable patch'
  }

  if (/^(Bash|shell|exec_command|local_shell|unified_exec)$/i.test(tool)) {
    // A shell tool can send ["bash", "-lc", "<command>"]: use the longest string.
    const command = texts.reduce((a, b) => (b.length > a.length ? b : a), '')
    for (const c of simpleCommands(command))
      for (const r of deny.bash) if (r.re.test(c)) return `${r.rule} matches \`${c}\``
    const paths = commandPaths(command, cwd)
    const read = hit(deny.read, paths)
    if (read) return `the command names a file that agents may not read (${read})`
    if (WRITES.test(command)) {
      const edit = hit(deny.edit, paths)
      if (edit) return `the command can write a protected file (${edit})`
    }
  }
  return null
}

function main() {
  let input, deny
  try {
    input = JSON.parse(readFileSync(0, 'utf8'))
    deny = loadDeny()
  } catch (err) {
    console.error(
      `deny-guard: cannot read the hook input or .claude/settings.json (${err.message}). Refusing.`
    )
    process.exit(2)
  }
  const why = refusal(input, deny)
  if (!why) process.exit(0)
  console.error(
    `Blocked by .codex/deny-guard.mjs: ${why}.\n` +
      'The rule is in permissions.deny of .claude/settings.json. Do not try another way to do ' +
      'the same thing. If the task needs it, stop and ask the user.'
  )
  process.exit(2)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main()
