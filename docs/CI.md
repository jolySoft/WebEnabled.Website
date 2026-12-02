# CI pipeline and gates

Implemented in slice 01 (`.github/workflows/ci.yml`) and extended in slice 02 (end-to-end). This document is the contract; the workflow file must match it.

## Triggers

- `pull_request` targeting `main`
- `push` to `main` (keeps `main`'s status honest after merges)
- Concurrency: one run per ref, cancelling superseded runs on the same PR.

## Gates

Each gate is a separate step (or job) so a failure names its cause. All must pass for a PR to merge.

| # | Gate | Command | Fails when | From slice |
|---|---|---|---|---|
| 1 | Install | `npm ci` | Lockfile out of date with `package.json` | 01 |
| 2 | Format | `npm run format:check` | Any file differs from Prettier output | 01 |
| 3 | Lint | `npm run lint` | Any ESLint error (warnings are errors in CI: `--max-warnings 0`) | 01 |
| 4 | Types | `npm run typecheck` | Any TypeScript error (strict mode) | 01 |
| 5 | Unit and component tests | `npm run test:ci` | Any failing test, or coverage below threshold | 01 |
| 6 | Build | `npm run build` | Build error | 01 |
| 7 | End to end | `npm run test:e2e` | Any failing Playwright test against the built site | 02 |
| 8 | Accessibility | part of e2e (axe) | Any serious or critical axe violation on a tested route | 02 |

Coverage thresholds start at 80% lines and branches for `src/` (excluding entry points and generated files) and may be raised, never lowered without an ADR.

Artifacts uploaded on failure: Playwright HTML report and traces. Coverage summary is written to the job summary.

## Environment

- `ubuntu-latest`, Node version read from `.nvmrc`, npm cache enabled via `actions/setup-node`.
- Playwright browsers installed with `npx playwright install --with-deps chromium` (Chromium only to start; add WebKit when the phone layout lands in slice 13).
- Actions pinned to a major version; Dependabot keeps them and npm dependencies current (weekly, grouped).

## Branch protection on `main` (set up by the repo owner)

Configured once in GitHub, after slice 01 has merged so the check names exist. In **Settings → Branches → Add rule** (or a ruleset) for `main`:

- Require a pull request before merging, with at least one approval if collaborators are added (solo: require PR, no approval count).
- Require status checks to pass: the CI job(s) named in `ci.yml`, and require branches to be up to date before merging.
- Require linear history; allow squash merge only (or rebase merge if you want the red/green/refactor commits kept on `main`: see below).
- Require conversation resolution before merging, so every Copilot (and human) review thread is fixed or answered first.
- Block force pushes and deletions.

## Copilot code review (set up by the repo owner)

Copilot reviews using `.github/copilot-instructions.md`. It also reads `CLAUDE.md`. Can be set up now, before slice 01:

1. **Settings → Rules → Rulesets → New branch ruleset**, target `main`, enforcement Active. Tick **Automatically request Copilot code review** and **Review new pushes**, so Copilot re-reviews after each fix.
2. **Optional: let Copilot approve.** In the repository's Copilot code review settings, turn on **Allow Copilot to approve pull requests**. Turn on **Allow Copilot approvals to count toward merge requirements** only if branch protection requires an approval. The instructions file tells Copilot to approve only when nothing high or medium is open and its earlier threads are resolved. A push after an approval dismisses it, and Copilot reviews again.
3. To ask for a review by hand: `gh pr edit <n> --add-reviewer @copilot`, or the re-request icon next to Copilot in the PR's Reviewers list.

Copilot's approval is a signal, not the merge decision. The owner still merges.

**Merge style decision.** Squash merging keeps `main` tidy but hides the red, green, refactor sequence inside one commit; the sequence stays visible in the PR. Rebase merging keeps every commit on `main`, which means red commits land on `main` (each one is followed by its green commit). Recommended: **squash**, since the PR is the record of the process. Confirm in slice 01.

## Local parity

`npm run verify` runs gates 2 to 8 in the same order. If CI and `verify` ever disagree, fixing that disagreement is a bug fix with its own test or check.
