<p align="center"><img src="design_assets/logo/banner.svg" alt="" width="621"></p>

# Web3nabled website

[![CI status on main](https://img.shields.io/github/actions/workflow/status/jolySoft/WebEnabled.Website/ci.yml?branch=main&label=CI&color=bb3924&logo=githubactions&logoColor=white&style=flat-square&labelColor=16181b)](https://github.com/jolySoft/WebEnabled.Website/actions/workflows/ci.yml?query=branch%3Amain)
[![Live site status](https://img.shields.io/website?url=https%3A%2F%2Fweb3nabled.pages.dev&label=live&up_message=online&down_message=offline&up_color=bb3924&down_color=bb3924&logo=cloudflarepages&logoColor=white&style=flat-square&labelColor=16181b)](https://web3nabled.pages.dev)
[![Date of the last commit on main](https://img.shields.io/github/last-commit/jolySoft/WebEnabled.Website/main?color=bb3924&style=flat-square&labelColor=16181b)](https://github.com/jolySoft/WebEnabled.Website/commits/main)

[![React version range from package.json](https://img.shields.io/github/package-json/dependency-version/jolySoft/WebEnabled.Website/react/main?label=React&logo=react&logoColor=61dafb&color=4a5158&style=flat-square&labelColor=16181b)](https://github.com/jolySoft/WebEnabled.Website/blob/main/package.json)
[![TypeScript version range from package.json](https://img.shields.io/github/package-json/dependency-version/jolySoft/WebEnabled.Website/dev/typescript/main?label=TypeScript&logo=typescript&logoColor=white&color=4a5158&style=flat-square&labelColor=16181b)](https://github.com/jolySoft/WebEnabled.Website/blob/main/package.json)
[![Vite version range from package.json](https://img.shields.io/github/package-json/dependency-version/jolySoft/WebEnabled.Website/dev/vite/main?label=Vite&logo=vite&logoColor=white&color=4a5158&style=flat-square&labelColor=16181b)](https://github.com/jolySoft/WebEnabled.Website/blob/main/package.json)
[![Vitest version range from package.json](https://img.shields.io/github/package-json/dependency-version/jolySoft/WebEnabled.Website/dev/vitest/main?label=Vitest&logo=vitest&logoColor=white&color=4a5158&style=flat-square&labelColor=16181b)](https://github.com/jolySoft/WebEnabled.Website/blob/main/package.json)
[![Node.js 26](https://img.shields.io/badge/Node.js-26-4a5158?logo=nodedotjs&logoColor=white&style=flat-square&labelColor=16181b)](.nvmrc)

[![Built with Claude Code](https://img.shields.io/badge/built%20with-Claude%20Code-bb3924?logo=claude&logoColor=white&style=flat-square&labelColor=16181b)](CLAUDE.md)
[![Reviewed by GitHub Copilot](https://img.shields.io/badge/reviewed%20by-Copilot-bb3924?logo=githubcopilot&logoColor=white&style=flat-square&labelColor=16181b)](.github/copilot-instructions.md)
[![Code style: Prettier](https://img.shields.io/badge/code%20style-Prettier-4a5158?logo=prettier&logoColor=white&style=flat-square&labelColor=16181b)](.prettierrc.json)
[![Dependabot enabled](https://img.shields.io/badge/Dependabot-enabled-4a5158?logo=dependabot&logoColor=white&style=flat-square&labelColor=16181b)](.github/dependabot.yml)

In text: [CI runs on `main`](https://github.com/jolySoft/WebEnabled.Website/actions/workflows/ci.yml?query=branch%3Amain) · [the live site](https://web3nabled.pages.dev) · dependency versions in [`package.json`](https://github.com/jolySoft/WebEnabled.Website/blob/main/package.json).

A terminal-style personal company site, built with React. The product spec is [`design_assets/SPEC.md`](design_assets/SPEC.md).

Live site: <https://web3nabled.pages.dev> (Cloudflare Pages, deployed from `main`).

## Prerequisites

- **Node.js 26** (the version in `.nvmrc`). Use a version manager so it switches automatically, for example [fnm](https://github.com/Schniz/fnm): `fnm install` in the repo, with `eval "$(fnm env --use-on-cd)"` in your shell profile.
- **GitHub CLI** (`gh`), authenticated, for the PR workflow.
- **Playwright Chromium** for the end-to-end tests: `npx playwright install chromium` once after `npm ci` (Linux may need `--with-deps`). The tests run in two projects: a desktop and a 390 × 844 touch phone, both in Chromium.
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
| `npm run build` | Production build into `dist/`, with every route prerendered to HTML and a `404.html` (ADR 0006) |
| `npm run preview` | Serve the built `dist/` locally |
| `npm test` | Vitest in watch mode |
| `npm run test:ci` | Vitest once, with coverage thresholds (80% lines and branches) |
| `npm run test:e2e` | Playwright end-to-end and axe accessibility tests in Chromium, against `vite preview` of `dist/` (run `npm run build` first). Set `E2E_BASE_URL` to test a deployed site instead |
| `npm run lint` | ESLint, failing on any warning |
| `npm run format` / `format:check` | Prettier write / check (Markdown and `design_assets/` are excluded) |
| `npm run typecheck` | TypeScript in strict mode, no output |
| `npm run verify` | Every local gate in CI order: format, lint, types, tests, build, end to end. Must pass before pushing |

## Project layout

```
src/                 application code and its tests (*.test.ts, *.test.tsx)
src/test/setup.ts    test setup (jest-dom matchers, cleanup)
src/styles/          global styles; imports the tokens and fonts from design_assets/
src/content/         content models and the loader for design_assets/content/
src/commands/        the command parser: commands, routes and URL paths
src/terminal/        the terminal: shell and tab state, URL handling, scrollback, tabs, prompt, output and screens
vite-plugins/        build-time plugins (content: reads design_assets/content/ as virtual:content)
scripts/             CI helper scripts (installing Playwright's browser)
e2e/                 Playwright end-to-end and accessibility tests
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
- A smoke check confirms each deployed URL serves the site, and a Playwright test confirms it renders in Chromium.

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
