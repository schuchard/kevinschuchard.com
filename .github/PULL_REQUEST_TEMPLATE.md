## What

<!-- What changed, at a glance. The diff in one or two sentences. -->

## Why

<!-- The problem, motivation, or context. Link any issue/note if there is one. -->

## Testing

<!-- How YOU verified this works — the evidence. Commands run, manual steps,
     what you checked in the preview/app. Note anything you couldn't test and
     why. Reviewer-facing instructions go in "How To Test" below, not here. -->

## How To Test

<!-- Steps for the REVIEWER to verify this themselves. Not a repeat of "Testing"
     above: that is what you already did, this is what they should do.

     Write for someone who has not read the diff. Number the steps, give exact
     commands, and after each one say what they should SEE — plus what a failure
     looks like, so a passing result is distinguishable from nothing happening.

     Fill in both headings below. If one genuinely doesn't apply, say so in a
     line ("No app changes — nothing to run") rather than deleting it. -->

### Locally

<!-- - **Prerequisites.** Branch checkout, `pnpm install`, `pnpm dev`, plus any
       env vars from `.env.example` the change needs.
     - **Hand-built state.** If the reviewer must force a state the app won't
       produce on its own (a direct DB edit, a feature flag), give the exact
       snippet — and the command to put it back.
     - **The negative case.** What should NOT happen. For a gate or a guard, say
       what being wrongly locked out or wrongly let through looks like.

     If something can't be exercised locally, say WHY and name the test that
     covers it instead. -->

### In production

<!-- The checks that only mean something against real infrastructure.
     - **Where it lands.** Which environment `main` deploys to, and whether the
       PR preview deploy is safe to click through.
     - **The smoke check.** The shortest path through this change on the real
       site, and the single thing that confirms it worked.
     - **Where to look when it doesn't.** Logs, analytics, dashboards.
     - **Rollback.** How to undo it, and anything that is NOT reversible that
       way (a migration, a sent email, a charge).

     "Nothing to verify beyond the deploy succeeding" is a fine answer for a
     docs or tooling change. -->

## Reviewer Notes

<!-- Where to start, decisions you're unsure about, things to look at closely,
     or anything intentionally left out of scope. -->

## Merge Impact

<!-- What's the risk of merging this?
     - Blast radius: what breaks if this is wrong?
     - Migrations / data changes / config or env changes / new dependencies?
     - Reversible? Whether it can safely be undone, and what would linger if not.
     - "Low risk — isolated UI change" is a fine answer when it's true. -->

## Changelog

<!--
REQUIRED: add your entry to the "Unreleased" section of CHANGELOG.md in this PR.
CI fails if CHANGELOG.md isn't touched.

- User-facing? Add it under "✨ For users" in user language.
- Not user-facing? Add it under "🔧 Platform & under-the-hood".

Genuinely nothing to log (a revert, a comment typo)? Add the `skip-changelog` label.
-->

- [ ] I added an entry to the **Unreleased** section of [`CHANGELOG.md`](../blob/main/CHANGELOG.md)
