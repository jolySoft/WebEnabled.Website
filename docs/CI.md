# CI pipeline and gates

Implemented in slice 01 (`.github/workflows/ci.yml`, including deployment) and extended in slice 02 (end-to-end). This document is the contract; the workflow file must match it.

## Triggers

- `pull_request` targeting `main`
- `push` to `main` (keeps `main`'s status honest after merges)
- Concurrency: one run per ref, cancelling superseded runs on the same PR. On `main` a running deploy is never cancelled. If several merges land while one is running, GitHub keeps only the newest waiting run, and that run deploys and smoke-checks the newest `main`, which contains every earlier merge. This is deliberate. Deploying each merge in parallel could let an older build finish last and overwrite newer code in production. A slice counts as deployed when a successful `main` run includes its merge commit.

## Gates

Each gate is a separate step (or job) so a failure names its cause. All must pass for a PR to merge. The workflow has two jobs, which are also the check names for branch protection: **Verify** (gates 1 to 8) and **Deploy** (gates 9 and 10). Deploy runs only when the Cloudflare secrets are available.

| # | Gate | Command | Fails when | From slice |
|---|---|---|---|---|
| 1 | Install | `npm ci` | Lockfile out of date with `package.json` | 01 |
| 2 | Format | `npm run format:check` | Any file differs from Prettier output (Markdown and `design_assets/` excluded, see `.prettierignore`) | 01 |
| 3 | Lint | `npm run lint` | Any ESLint error (warnings are errors in CI: `--max-warnings 0`) | 01 |
| 4 | Types | `npm run typecheck` | Any TypeScript error (strict mode) | 01 |
| 5 | Unit and component tests | `npm run test:ci` | Any failing test, or coverage below threshold | 01 |
| 6 | Build | `npm run build` | Build error | 01 |
| 7 | End to end | `npm run test:e2e` | Any failing Playwright test against the built site | 02 |
| 8 | Accessibility | part of e2e (axe) | Any serious or critical axe violation on a tested route | 02 |
| 9 | Deploy | `wrangler pages deploy dist` | Upload fails. PRs deploy a preview, `main` deploys production | 01 |
| 10 | Smoke | `curl` the deployed URL and an unknown path (which must return 404 with the prerendered 404 page), then `e2e/smoke.spec.ts` and `e2e/styles.spec.ts` in Chromium against it | Not 200, the HTML shell is missing, the page does not render its heading, or its styles, fonts or origins are wrong | 01, browser check 02, styles 03 |

Coverage thresholds start at 80% lines and branches for `src/` (excluding entry points and generated files) and may be raised, never lowered without an ADR.

Artifacts uploaded on failure: Playwright HTML report and traces. Coverage summary is written to the job summary.

## Environment

- `ubuntu-latest`, Node version read from `.nvmrc`, npm cache enabled via `actions/setup-node`.
- Playwright's Chromium is installed by `scripts/install-playwright.sh`: just the browser, from Playwright's CDN, because GitHub's Ubuntu runners already have Chromium's system libraries. It falls back to `--with-deps` (apt), with three timed tries, only if the browser can't start. The apt mirror stalled three times on 3 December 2026, failing deploys. Add WebKit when the phone layout lands in slice 13.
- Actions pinned to a major version; Dependabot keeps them and npm dependencies current (weekly, grouped).

## Deployment (Cloudflare Pages)

The workflow uploads the built `dist/` with Wrangler (direct upload). Cloudflare's Git integration is **not** used, so nothing reaches Cloudflare without passing CI first. Production is the `main` branch of the Pages project `web3nabled`, at `https://web3nabled.pages.dev` unless Cloudflare assigns a different subdomain. Each PR gets a preview URL for its branch.

One-off setup by the owner, before slice 01's PR:

1. **API token.** In the Cloudflare dashboard: *My Profile → API Tokens → Create Token → Create Custom Token*.
   - Name: `GitHub Actions: web3nabled Pages`.
   - Permissions: *Account → Cloudflare Pages → Edit*.
   - Account resources: *Include → your account*.
   - No IP filtering, because GitHub runners have changing addresses. Copy the token: it is shown once.
2. **Account ID.** Shown on the *Workers & Pages* overview page, and in the menu next to the account name on the account home page.
3. **GitHub secrets.** *Repo Settings → Secrets and variables → Actions → New repository secret*: `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. Do not paste the token into a chat or commit it.
4. Do **not** create the Pages project or connect a Git repository in Cloudflare. The workflow creates the project on its first run.

Dependabot and fork PRs do not get repository secrets, so their Deploy job (deploy and smoke check) is skipped. A skipped job counts as passing for required checks. A push to `main` always runs Deploy, so missing secrets there fail the run rather than skipping production.

## Branch protection on `main` (the `main-ruleset` ruleset)

Already active: no deletion, no force push, signed commits, PR required, squash merge only, Copilot review on every push including drafts. Squash merge is the decided merge style: the PR is the record of the red, green, refactor sequence, and GitHub signs the squash commit.

## Hands-off merging

Decided in [ADR 0003](adr/0003-hands-off-merging.md). Once a ticket is in Ready, no human is needed. Claude, working as the machine account `jolysoft-claude`, builds the slice, opens the PR and turns on auto-merge (`gh pr merge <n> --auto --squash`). GitHub merges it only when every gate below passes. Claude never merges by hand and never bypasses a rule.

Settings this relies on:

- Repo *Settings → General → Pull Requests*: **Allow auto-merge** and **Automatically delete head branches**.
- In `main-ruleset`:
  - Required approvals: 1. **Dismiss stale approvals on push. Require approval of the most recent push.**
  - Require conversation resolution before merging.
  - **Required status checks: `Verify` and `Deploy`**, with branches up to date before merging.
- Copilot code review settings: **Allow Copilot to approve pull requests** and **Allow Copilot approvals to count toward merge requirements**. Review effort: Balanced.
- Repo *Settings → Actions → Policies*: an event policy that allows `pull_request_target`, which GitHub blocks by default on public repositories. The Copilot review workflow needs it.
- `jolysoft-claude` is a collaborator with the Write role and is not in any bypass list. The owner keeps the bypass, for emergencies only.

Secrets: `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` are repository secrets. `GH_PR_TOKEN` is a secret of the `copilot-review` environment, limited to `main`, and must never be a repository secret (see "Copilot code review" below).

**Limits to be aware of.** Copilot's approval is the only review. Claude resolves the threads it answers, so a reason Claude gives for not changing something is checked only by Copilot's next review, which sees it in the PR description or the code. The hard gates are CI, the deploy and the smoke check. The owner can pull a ticket out of Ready, or review the merged PRs afterwards. Dependabot PRs always need the owner's approval.

## Copilot code review

Copilot reviews every PR to `main`, using `.github/copilot-instructions.md`. It also reads `CLAUDE.md`. It approves when it finds nothing high or medium, and its approval counts toward the one required approval (tested on PRs #23 and #24).

How a review is requested:

- `main-ruleset` requests one on every push, including draft PRs. GitHub makes that request **in the PR author's name**, so it only happens when the author has Copilot. It covers the owner's PRs.
- Claude's PRs are authored by the machine account `jolysoft-claude`, which has no Copilot, so the ruleset never reviews them. The **Copilot review** workflow (`.github/workflows/copilot-review.yml`) covers them: on every PR open, push, reopen, ready-for-review and retarget to `main` it requests a review with `GH_PR_TOKEN`, a fine-grained token owned by the repo owner (this repo only, *Pull requests: write*). The job, **Copilot review of head**, then waits until Copilot has submitted a review of the PR's current head commit. It reads the PR's live head rather than trusting the triggering event, and counts only reviews by `copilot-pull-request-reviewer[bot]` submitted after the run started. If the review lands on an older commit, because the request was absorbed by a review already in progress, it asks again. It fails if the secret is missing or no review of the head arrives within 25 minutes, so a PR is never left silently unreviewed. A new push cancels the run for the older head. Fork and Dependabot PRs are skipped.
- **Dependabot PRs get no Copilot review.** Dependabot has no Copilot, so the ruleset does not request one, and workflow runs Dependabot triggers cannot read `GH_PR_TOKEN`. The required approval therefore comes from the owner: check CI is green, read the changelog for major bumps, approve and merge. Their Deploy job is skipped (no secrets), so an Actions bump that touches the Deploy job is first exercised by the production deploy after merge; check that run.
- `GH_PR_TOKEN` could approve a PR **as the owner**, which would satisfy the required approval without Copilot. So no PR can change the code that holds it. The workflow uses `pull_request_target`, which runs the copy on `main`, never the PR's, and checks out no PR code. The token is a secret of the `copilot-review` **environment**, whose deployment branches are limited to `main`, so a workflow edited on a PR branch cannot read it either. It must never be a repository secret. A change to this workflow only takes effect after it merges to `main`.
- To ask by hand: the re-request icon next to Copilot in the PR's Reviewers list. Requests made as `jolysoft-claude` are dropped, so Claude re-runs the workflow instead: `gh run rerun <run id>` on the PR's latest **Copilot review** run. A re-run always requests a review, even when the run it replays came from a description edit.

Copilot's verdict is the state of its submitted review on the PR's **current head commit**: `APPROVED` or not. The overview text, the number of open threads and closed issues are not approvals. Copilot does not see replies on its threads, so when Claude answers a comment with a reason rather than a fix, the reason also goes in the PR description or the code (a comment or a test), where the next review can see it.

`GH_PR_TOKEN` expires. When it does, the workflow fails with a clear error; the owner regenerates the token and updates the `copilot-review` environment secret.

## Local parity

`npm run verify` runs gates 2 to 8 in the same order. Gates 9 and 10 run only in CI. If CI and `verify` ever disagree, fixing that disagreement is a bug fix with its own test or check.
