---
name: pull-request
description: Fill out the PR template correctly. Use when opening a pull request or writing a PR description. Covers the required sections, the Testing vs How To Test distinction, and stacked PRs.
---

# Opening a pull request

Fill out `.github/PULL_REQUEST_TEMPLATE.md`. Populate every section: What, Why, Testing, How To Test (Locally and In production), Reviewer Notes, Merge Impact. The `PR description follows template` check fails on an empty section; template comments do not count as content.

**Testing** and **How To Test** are different. Testing is the evidence of what you already verified. How To Test is numbered steps for the reviewer, with what they should see and what a failure looks like.

## Before you open it

Run `pnpm check`. CI runs the same typecheck, lint, format, test and build steps.

## Stacked PRs

Base each PR on the branch of the PR below it, not on `main`. Only the bottom PR targets `main`. Open each description with one line that names the stack and this PR's place in it. Merge bottom up with merge commits.
