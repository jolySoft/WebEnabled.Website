# Slice 01: Hello world scaffold, CI and deployment

Status: in progress
Branch: `slice/01-scaffold`
Issue: #4
PR: #
Spec sections: §2 (stack), §13 (hosting, now decided)

## Goal

A developer can clone the repo, run one install and one command to pass every local gate, and see a "Hello, world" page. Every PR is checked by CI and deployed to a Cloudflare Pages preview, and every merge to `main` goes live in production.

## Acceptance criteria

1. [ ] The page shows a level-1 heading "Web3nabled" and the text "Hello, world". (component: `src/App.test.tsx`)
2. [ ] `index.html` sets the document title to "Web3nabled" and the language to `en`. (unit: `src/index-html.test.ts`; also checked on the deployed site by gate 10)
3. [ ] Vite, React and strict TypeScript at the repo root, with `src/` for code and `design_assets/` untouched. (gate: `npm run typecheck`, `npm run build`)
4. [ ] Vitest (jsdom) with 80% line and branch coverage thresholds for `src/`. (gate: `npm run test:ci`)
5. [ ] ESLint flat config (typescript-eslint, react-hooks, jsx-a11y) with zero warnings, and Prettier. (gates: `npm run lint`, `npm run format:check`)
6. [ ] npm scripts `dev`, `build`, `preview`, `test`, `test:ci`, `lint`, `format`, `format:check`, `typecheck` and `verify` exist. `verify` runs gates 2 to 6 in CI order. (manual: run `npm run verify`)
7. [ ] `.nvmrc` pins Node 26 (current Active LTS); `.gitignore` covers `node_modules`, `dist`, `coverage` and Playwright output. (manual: file review)
8. [ ] `.github/workflows/ci.yml` runs gates 1 to 6 on PRs to `main` and pushes to `main`, one run per ref, cancelling superseded PR runs. (CI: the PR's run)
9. [ ] Gate 9: the workflow deploys `dist/` to the Pages project `web3nabled` with Wrangler, creating the project if missing. PRs deploy a preview and the URL is posted on the PR; pushes to `main` deploy production. Skipped for Dependabot. (CI: the PR's run and the post-merge run on `main`)
10. [ ] Gate 10: after each deploy, the deployed URL returns 200 and its HTML contains `<title>Web3nabled</title>`. (CI: smoke step)
11. [ ] `.github/dependabot.yml` updates npm and GitHub Actions weekly, grouped. (manual: file review)
12. [ ] ADR 0002 records Cloudflare Pages with direct upload from GitHub Actions. ADR 0001 is accepted and points prerendering at ADR 0003. (manual: doc review)
13. [ ] `README.md` covers prerequisites, setup, every script, project layout, deployment and links to the workflow. (manual: doc review)
14. [ ] After merge, the production URL shows "Hello, world". (manual: definition of done, checked after merge)

## Out of scope

- Playwright end-to-end and accessibility tests, including a browser check of the preview (slice 02).
- Design tokens, fonts and styling (slice 03).
- Custom domain and security headers (after slice 15).
- Required status checks in the ruleset (owner, once this PR's check names exist).

## Design notes

- The heading and text are temporary scaffold copy, replaced by the terminal in slice 06. They are the only text in a component, and they are not site content (§11), so they are not loaded from `design_assets/content/`.
- Deploy and smoke are separate jobs that need the CI job, so a failing gate never deploys.

## How to verify locally

```
npm ci
npm run verify
npm run dev   # then open the printed URL: "Web3nabled" heading and "Hello, world"
```

## Deferred / follow-ups

None yet.
