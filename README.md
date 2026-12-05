# kevinschuchard.com

The source of [kevinschuchard.com](https://www.kevinschuchard.com): Kevin Schuchard's work history, writing, talks, and projects, plus a small skiing game in the rule above the Timeline.

An AI coding agent maintains this repository under Kevin's direction. Kevin decides what gets built and merges each pull request.

## Ask an agent

The repository is written for an agent to read. Open it in a coding agent and ask your question.

- `CLAUDE.md` is the map: where things live, the commands, and the rules.
- `GLOSSARY.md` defines the terms.
- `src/snowline/README.md` covers the game.

The rules that matter are checks: lint rules for the layers of the game, a size budget in the build, and a test that fails when the rules of the game change without a new version.

## Run it

Requires Node 22 and pnpm (`corepack enable`).

```bash
pnpm install
pnpm dev          # http://localhost:3000
pnpm check        # build, typecheck, lint, format check, tests
```

## Contribute

This is a personal site, so it does not take feature requests. Issues for bugs and typos are welcome, and so are small fixes by pull request.

## License

The code is under the [MIT license](LICENSE). The content is not: see [content/LICENSE.md](content/LICENSE.md).
