#!/usr/bin/env bash
# Setup script for the Claude Code CLOUD environment (claude.ai/code).
#
# The cloud does not read this file from the repo. Paste its contents into the
# environment's "Setup script" field. It runs once per environment before
# Claude Code starts, and the VM filesystem is then cached. Keep it under about
# five minutes, or the cache is not built. Install machine-level tools only;
# anything that needs the checkout goes in .claude/session-setup.sh.
set -euo pipefail

# Node 22, the same as CI and .nvmrc.
if [ -s "$HOME/.nvm/nvm.sh" ]; then
  # shellcheck disable=SC1091
  . "$HOME/.nvm/nvm.sh" && nvm alias default 22 >/dev/null && nvm use 22 >/dev/null || true
fi

# pnpm, pinned to package.json "packageManager".
npm install -g pnpm@10.22.0 || true

# Playwright: uncomment when the project has e2e tests. Pin to the lockfile's
# @playwright/test version. Browsers land in ~/.cache/ms-playwright, which the
# snapshot keeps.
# npx -y playwright@<version> install --with-deps chromium

# Only for the AFK sandbox (.claude/afk-settings.json) on Linux.
# apt-get update -qq && apt-get install -y -qq bubblewrap socat

node --version
pnpm --version
