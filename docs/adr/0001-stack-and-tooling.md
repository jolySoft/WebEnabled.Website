# ADR 0001: Stack and tooling

Status: accepted
Date: 2026-12-01

## Context

`design_assets/SPEC.md` section 2 specifies React and recommends Vite, TypeScript and React Router, with content read from Markdown at build time and every route prerendered to static HTML. Hosting was undecided at the time; see ADR 0002. The site must work locally with minimal setup and be built test-first with CI gates.

## Decision

| Concern | Choice | Notes |
|---|---|---|
| Runtime | Node.js, current Active LTS, pinned in `.nvmrc` | Node 26 (slice 01) |
| Package manager | npm, with a committed `package-lock.json` | Ships with Node; nothing extra to install |
| Build and dev server | Vite | |
| UI | React, TypeScript in strict mode | |
| Routing | ~~React Router~~ The History API (ADR 0004) | URL layer only; the command parser maps commands to paths |
| Unit and component tests | Vitest, React Testing Library, jsdom, `@testing-library/user-event` | Same config as Vite |
| End-to-end tests | Playwright, with `@axe-core/playwright` for accessibility | Runs against the production build via `vite preview` |
| Lint and format | ESLint (flat config, typescript-eslint, react-hooks, jsx-a11y), Prettier | ESLint 9: `eslint-plugin-jsx-a11y` does not support 10 yet. Prettier skips Markdown |
| Content | Markdown with YAML front matter, parsed at build time | Library chosen in slice 04 |
| Prerendering | A custom `renderToString` script (ADR 0006) | Options: a Vite SSG plugin, or a small custom script using `renderToString` |
| CI and deployment | GitHub Actions; Cloudflare Pages | See `docs/CI.md` and ADR 0002 |

Versions: the latest stable release of each at the time slice 01 scaffolds, recorded in the lockfile.

## Consequences

- One `npm ci` sets up everything except Playwright's browser, which `npx playwright install chromium` adds.
- Test, build and dev server share Vite's configuration, so module resolution behaves the same everywhere.
- Deferring the prerender choice keeps early slices simple; slice 14 may restructure the entry point and must keep every earlier test green.
