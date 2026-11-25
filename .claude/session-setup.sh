#!/usr/bin/env bash
# SessionStart hook: make every session (main checkout, worktree, or cloud)
# ready to run `pnpm check` without spending turns on setup.
#
# Runs on every start and resume, so every step is idempotent.
# stdout goes into Claude's context: keep it to short status lines.
# Env files reach new worktrees through .worktreeinclude, not through this hook.
set -euo pipefail

say() { echo "[session-setup] $*"; }

# 1. Find the checkout this session works in. In a desktop-app worktree,
#    CLAUDE_PROJECT_DIR can name the main checkout, not the worktree. The hook
#    input on stdin has the session's cwd; use the git top level of it.
input="$(cat || true)"
session_cwd="$(printf '%s' "$input" | node -e '
  let s = ""; process.stdin.on("data", (d) => (s += d)).on("end", () => {
    try { process.stdout.write(JSON.parse(s).cwd ?? ""); } catch { /* no input */ }
  });' 2>/dev/null || true)"
start="${session_cwd:-${CLAUDE_PROJECT_DIR:-$PWD}}"
cd "$(git -C "$start" rev-parse --show-toplevel 2>/dev/null || echo "$start")"
[ -f package.json ] || exit 0

# 2. Fallback for worktrees made outside Claude Code (plain `git worktree add`),
#    which do not read .worktreeinclude: copy env files from the main checkout.
common_dir="$(git rev-parse --path-format=absolute --git-common-dir 2>/dev/null || true)"
if [ -n "$common_dir" ]; then
  main_root="$(dirname "$common_dir")"
  if [ "$PWD" != "$main_root" ]; then
    for f in .env.local .dev.vars; do
      if [ ! -e "$f" ] && [ -f "$main_root/$f" ]; then
        cp "$main_root/$f" "$f" && say "copied $f from the main checkout"
      fi
    done
  fi
fi

# 3. Dependencies. Runs every time so a changed lockfile is picked up. When
#    nothing changed, pnpm finishes in about a second.
if pnpm install --frozen-lockfile --prefer-offline >/dev/null 2>&1; then
  say "node_modules up to date in $PWD"
else
  say "pnpm install failed in $PWD. Run it and read the error."
fi

# 4. Cloud sessions (claude.ai/code) only.
if [ "${CLAUDE_CODE_REMOTE:-}" = "true" ]; then
  if [ ! -e .env.local ] && [ -f .env.example ]; then
    cp .env.example .env.local && say "cloud: created .env.local from .env.example"
  fi
  say "cloud session ready"
fi

exit 0
