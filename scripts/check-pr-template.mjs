#!/usr/bin/env node
// Verifies a pull request description follows .github/PULL_REQUEST_TEMPLATE.md.
//
// CI passes the PR body in via the PR_BODY env var (from
// `github.event.pull_request.body`). The check is structural: every section
// heading the template defines must be present, and the prose sections must
// actually be filled in — the template's `<!-- guidance -->` comments don't
// count as content. The "Changelog" section only has to exist here; whether an
// entry was really added is enforced separately by the Changelog workflow
// (which diffs CHANGELOG.md and honours the `skip-changelog` label).
//
// Run locally against a file with:  PR_BODY="$(cat body.md)" node scripts/check-pr-template.mjs

// Section headings from the template, in order. Keep in sync with
// .github/PULL_REQUEST_TEMPLATE.md.
const REQUIRED_SECTIONS = ['What', 'Why', 'Testing', 'Reviewer Notes', 'Merge Impact', 'Changelog']

// Sections that must contain author-written content, not just the heading. The
// Changelog section is intentionally excluded — its real requirement lives in
// the Changelog workflow — so we only assert its heading is present.
const SECTIONS_REQUIRING_CONTENT = new Set([
  'What',
  'Why',
  'Testing',
  'Reviewer Notes',
  'Merge Impact',
])

function fail(messages) {
  for (const message of messages) console.log(`::error::${message}`)
  console.log(
    '\nUpdate the PR description to match .github/PULL_REQUEST_TEMPLATE.md, ' +
      'filling in every section (the template comments are guidance, not content).'
  )
  process.exit(1)
}

const body = (process.env.PR_BODY ?? '').replace(/\r\n/g, '\n')

if (!body.trim()) {
  fail(['The PR description is empty. Populate the pull request template before merging.'])
}

// Bucket each line under the most recent `## ` heading so we can inspect each
// section's content independently.
const sections = new Map()
let current = null
for (const line of body.split('\n')) {
  const heading = line.match(/^##\s+(.+?)\s*$/)
  if (heading) {
    current = heading[1].trim()
    sections.set(current, [])
  } else if (current) {
    sections.get(current).push(line)
  }
}

const problems = []

for (const name of REQUIRED_SECTIONS) {
  if (!sections.has(name)) {
    problems.push(`Missing the "## ${name}" section.`)
    continue
  }

  if (!SECTIONS_REQUIRING_CONTENT.has(name)) continue

  // Strip the template's HTML-comment guidance and any checkbox boilerplate,
  // then require some real text to remain.
  const content = sections
    .get(name)
    .join('\n')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/^\s*-\s*\[[ xX]\].*$/gm, '')
    .trim()

  if (!content) {
    problems.push(
      `The "## ${name}" section is empty — fill it in (template guidance comments don't count).`
    )
  }
}

if (problems.length) fail(problems)

console.log('✓ PR description follows the template: all sections present and filled in.')
