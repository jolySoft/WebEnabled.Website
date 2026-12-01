# ADR 0001: Stack and tooling

Status: proposed (accepted when the `build-plan` PR merges)
Date: 2026-12-01

## Context

`design_assets/SPEC.md` section 2 specifies React and recommends Vite, TypeScript and React Router, with content read from Markdown at build time and every route prerendered to static HTML. Hosting is undecided. The site must work locally with minimal setup and be built test-first with CI gates.

## Decision

| Concern | Choice | Notes |
|---|---|---|
| Runtime | Node.js, current Active LTS, pinned in `.nvmrc` | Confirm the exact major in slice 01 |
| Package manager | npm, with a committed `package-lock.json` | Ships with Node; nothing extra to install |
| Build and dev server | Vite | |
| UI | React, TypeScript in strict mode | |
| Routing | React Router | URL layer only; the command parser maps commands to paths |
| Unit and component tests | Vitest, React Testing Library, jsdom, `@testing-library/user-event` | Same config as Vite |
| End-to-end tests | Playwright, with `@axe-core/playwright` for accessibility | Runs against the production build via `vite preview` |
| Lint and format | ESLint (flat config, typescript-eslint, react-hooks, jsx-a11y), Prettier | |
| Content | Markdown with YAML front matter, parsed at build time | Library chosen in slice 04 |
| Prerendering | Decided in slice 14 (ADR 0002) | Options: a Vite SSG plugin, or a small custom script using `renderToString` |
| CI | GitHub Actions | See `docs/CI.md` |

Versions: the latest stable release of each at the time slice 01 scaffolds, recorded in the lockfile.

## Consequences

- One `npm ci` sets up everything except Playwright's browser, which `npx playwright install chromium` adds.
- Test, build and dev server share Vite's configuration, so module resolution behaves the same everywhere.
- Deferring the prerender choice keeps early slices simple; slice 14 may restructure the entry point and must keep every earlier test green.
