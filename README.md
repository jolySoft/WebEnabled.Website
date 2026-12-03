# Web3nabled website

A terminal-style personal company site, built with React. The product spec is [`design_assets/SPEC.md`](design_assets/SPEC.md).

Live site: <https://web3nabled.pages.dev> (Cloudflare Pages, deployed from `main`).

## Prerequisites

- **Node.js 26** (the version in `.nvmrc`). Use a version manager so it switches automatically, for example [fnm](https://github.com/Schniz/fnm): `fnm install` in the repo, with `eval "$(fnm env --use-on-cd)"` in your shell profile.
- **GitHub CLI** (`gh`), authenticated, for the PR workflow.
- **Signed commits**: `main` only accepts signed commits. Any Git signing method that GitHub verifies works (SSH, GPG, or the 1Password SSH agent).

## Setup

```
npm ci
npm run verify
npm run dev
```

`npm run dev` prints a local URL that shows the site.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the Vite dev server with hot reload |
| `npm run build` | Type-check and build the production site into `dist/` |
| `npm run preview` | Serve the built `dist/` locally |
| `npm test` | Vitest in watch mode |
| `npm run test:ci` | Vitest once, with coverage thresholds (80% lines and branches) |
| `npm run lint` | ESLint, failing on any warning |
| `npm run format` / `format:check` | Prettier write / check (Markdown and `design_assets/` are excluded) |
| `npm run typecheck` | TypeScript in strict mode, no output |
| `npm run verify` | Every local gate in CI order: format, lint, types, tests, build. Must pass before pushing |

## Project layout

```
src/                 application code and its tests (*.test.ts, *.test.tsx)
src/test/setup.ts    test setup (jest-dom matchers, cleanup)
index.html           the HTML shell Vite builds from
design_assets/       spec, tokens, fonts, logo, content and reference screens (source material, not edited by code)
docs/                build plan, workflow, CI contract, feature docs and ADRs
.github/             CI workflow, Dependabot, PR and issue templates, Copilot instructions
.claude/skills/      project skills for Claude Code (the slice workflow)
```

## Deployment

The `CI` workflow (`.github/workflows/ci.yml`) deploys to Cloudflare Pages after the checks pass:

- **Pull requests** get a preview URL, posted as a comment on the PR.
- **`main`** deploys to production.
- A smoke check confirms each deployed URL serves the site.

It needs the repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. See "Deployment" in [`docs/CI.md`](docs/CI.md) and [ADR 0002](docs/adr/0002-hosting-cloudflare-pages.md).

## How this project is built

- [`docs/BUILD_PLAN.md`](docs/BUILD_PLAN.md): the ordered slices and their status
- [Project board](https://github.com/users/jolySoft/projects/3): one issue per slice, Backlog → Ready → In progress → In review → Done
- [`docs/WORKFLOW.md`](docs/WORKFLOW.md): one slice, one branch, red/green/refactor, one PR, then see it through to production
- [`docs/CI.md`](docs/CI.md): the pipeline gates, deployment and branch protection
- [`docs/adr/`](docs/adr/): architecture decisions
- [`.github/copilot-instructions.md`](.github/copilot-instructions.md): what Copilot checks when it reviews a PR
- [`CLAUDE.md`](CLAUDE.md) and [`.claude/skills/slice`](.claude/skills/slice/SKILL.md): how Claude Code follows the workflow
- Claude Code works on GitHub as the machine account [`jolysoft-claude`](https://github.com/jolysoft-claude), with Write access and no ruleset bypass
