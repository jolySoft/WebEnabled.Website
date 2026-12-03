# Slice 01: Hello world scaffold, CI and deployment

Status: done
Branch: `slice/01-scaffold`
Issue: #4
PR: #20
Spec sections: §2 (stack), §13 (hosting, now decided)

## Goal

A developer can clone the repo, run one install and one command to pass every local gate, and see a "Hello, world" page. Every PR is checked by CI and deployed to a Cloudflare Pages preview, and every merge to `main` goes live in production.

## Acceptance criteria

1. [x] The page shows a level-1 heading "Web3nabled" and the text "Hello, world". (component: `src/App.test.tsx`)
2. [x] `index.html` sets the document title to "Web3nabled" and the language to `en`. (unit: `src/index-html.test.ts`; also checked on the deployed site by gate 10)
3. [x] Vite, React and strict TypeScript at the repo root, with `src/` for code and `design_assets/` untouched. (gate: `npm run typecheck`, `npm run build`)
4. [x] Vitest (jsdom) with 80% line and branch coverage thresholds for `src/`. (gate: `npm run test:ci`)
5. [x] ESLint flat config (typescript-eslint, react-hooks, jsx-a11y) with zero warnings, and Prettier. (gates: `npm run lint`, `npm run format:check`)
6. [x] npm scripts `dev`, `build`, `preview`, `test`, `test:ci`, `lint`, `format`, `format:check`, `typecheck` and `verify` exist. `verify` runs gates 2 to 6 in CI order. (manual: run `npm run verify`)
7. [x] `.nvmrc` pins Node 26 (current Active LTS); `.gitignore` covers `node_modules`, `dist`, `coverage` and Playwright output. (manual: file review)
8. [x] `.github/workflows/ci.yml` runs gates 1 to 6 on PRs to `main` and pushes to `main`, one run per ref, cancelling superseded PR runs. (CI: the PR's run)
9. [x] Gate 9: the `Deploy` job deploys `dist/` to the Pages project `web3nabled` with Wrangler, creating the project if missing. PRs deploy a preview and the URL is posted on the PR; pushes to `main` deploy production. Skipped when the Cloudflare secrets are unavailable (Dependabot, forks). (CI: the PR's run and the post-merge run on `main`)
10. [x] Gate 10: after each deploy, the deployed URL returns 200 and its HTML contains `<title>Web3nabled</title>`. (CI: smoke step in `Deploy`)
11. [x] `.github/dependabot.yml` updates npm and GitHub Actions weekly, grouped. (manual: file review)
12. [x] ADR 0002 records Cloudflare Pages with direct upload from GitHub Actions. ADR 0001 is accepted and points prerendering at ADR 0003. (manual: doc review)
13. [x] `README.md` covers prerequisites, setup, every script, project layout, deployment and links to the workflow. (manual: doc review)
14. [x] Merge style is squash only, recorded in `docs/CI.md` and enforced by `main-ruleset`. (manual: doc review)
15. [x] After merge, the production URL shows "Hello, world". (manual: definition of done, checked by the owner after merge on 2026-12-02; slice 02 makes it an automated browser check on every production deploy)

## Out of scope

- Playwright end-to-end and accessibility tests, including a browser check of the preview (slice 02).
- Design tokens, fonts and styling (slice 03).
- Custom domain and security headers (after slice 15).
- Required status checks in the ruleset (owner, once this PR's check names exist).

## Design notes

- The heading and text are temporary scaffold copy, replaced by the terminal in slice 06. They are the only text in a component, and they are not site content (§11), so they are not loaded from `design_assets/content/`.
- `Deploy` needs `Verify`, so a failing gate never deploys. The smoke check is a step of `Deploy`, so the branch-protection checks are just `Verify` and `Deploy`.
- `Deploy` runs when the Cloudflare secrets exist (an output of `Verify`), rather than special-casing Dependabot and forks.
- `Deploy` installs from the lockfile with `npm ci --ignore-scripts` and gives the Cloudflare secrets only to the Wrangler steps. No dependency install script runs in that job, so none can read the token or tamper with Wrangler before it uses the token. (An earlier `npx wrangler@<version>` shortcut skipped the lockfile and the `ws` override and exposed the token to install scripts; Copilot caught it, and then that scripts could still tamper with Wrangler before the token step.)
- The deployment URL is read from Wrangler's structured output file, not from log text. The project check fails on any lookup error and tolerates another run creating the project first. The smoke check requires exactly HTTP 200.
- ESLint is pinned to 9 because `eslint-plugin-jsx-a11y` does not support 10. Dependabot ignores ESLint majors until it does (ADR 0001).
- `ws` is overridden under Wrangler to a release without GHSA-37g9-w4hg-h9qr. Wrangler only uses it in its local dev server. Remove the override when Wrangler ships a fixed `ws` itself.
- Prettier skips Markdown (it would reflow the docs' tables) and `design_assets/`.
- TypeScript options are shared in `tsconfig.base.json`; `tsconfig.app.json` (browser code, no Node globals) and `tsconfig.node.json` (Vite config) extend it.
- Self-review: `/code-review` found 9 issues (3 in the deploy job). All were fixed, and the README one was already in progress. `/simplify` changes were applied, except: keeping `tsc -b` in `build` (incremental, nearly free, keeps `npm run build` safe on its own), not adding `@eslint/compat` to share ignore files (a new dependency for little gain), and keeping the automatic Pages project check (one API call, no manual setup).

## How to verify locally

```
npm ci
npm run verify
npm run dev   # then open the printed URL: "Web3nabled" heading and "Hello, world"
```

## Deferred / follow-ups

- Owner: add `Verify` and `Deploy` as required status checks in `main-ruleset` once this PR's run has created them.
- Slice 02: run the browser smoke test against the preview URL.
