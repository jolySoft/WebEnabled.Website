# ADR 0003: Hands-off merging with Copilot's approval as the one review

Status: accepted
Date: 2026-12-03

## Context

The owner wants Ready tickets to go from build to production without a human step (`docs/WORKFLOW.md`). Up to slice 01, Claude's PRs were authored under the owner's account. The owner could not approve their own PRs, Copilot had only ever left `COMMENTED` reviews, and every merge used the owner's ruleset bypass.

A plan drafted with Copilot (kept on the `chore/auto-pr` branch, not merged) proposed native Copilot approval plus a second, Copilot-powered fallback reviewer in GitHub Actions for PRs the native reviewer would not approve. Alternatives considered:

- **Zero required approvals**, relying on CI, deploy and smoke checks alone. Rejected once Copilot was shown to approve: a real review is a stronger gate.
- **A fallback reviewer.** Rejected: asking a second reviewer from the same model family until one approves is reviewer shopping, and it would add a GitHub App, credentials and security-sensitive workflow code out of proportion to the site.
- **A Copilot plan for Claude's account.** Workable, but it costs a subscription. The owner chose a workflow using their own Copilot instead.

Facts established on 2026-12-03 by test PRs #23 to #26:

- With Copilot's auto-approval settings on, Copilot submits `APPROVED`, and that approval satisfies the one-approval rule (#23).
- `main-ruleset` requests Copilot reviews **in the PR author's name**, so the author needs Copilot. An author without it gets no review, and requests made by that account are silently dropped (#24).
- The REST reviewer request with `copilot-pull-request-reviewer[bot]` works, but bots never appear in `requested_reviewers`, so success has to be judged from submitted reviews (#25).
- GitHub blocks `pull_request_target` on public repositories by default. A repository Actions event policy must allow it (#26).

## Decision

- **Claude has its own GitHub identity**, the machine account `jolysoft-claude`: Write role, no ruleset bypass, signing key on that account, classic token (`repo`, `workflow`, `project`, `read:org`) kept in the gitignored `.claude/settings.local.json`. Only the owner keeps the bypass, for emergencies.
- **Copilot's approval is the one required approval.** It approves when it finds nothing high or medium (`.github/copilot-instructions.md`). Approval means a submitted `APPROVED` review on the current head commit, nothing else.
- **The Copilot review workflow** (`.github/workflows/copilot-review.yml`) requests Copilot's review on every PR, using `GH_PR_TOKEN`, a fine-grained token of the owner's with *Pull requests: write* on this repo. Its job, **Copilot review of head**, passes only once Copilot has reviewed the PR's live head. Because that token could approve as the owner, no PR code can reach it: the workflow runs on `pull_request_target`, so the copy on `main` runs, it checks out nothing, and the token is a secret of the `copilot-review` environment, which only `main` may use. A repository Actions policy allows `pull_request_target` for this.
- **GitHub auto-merge** merges when every gate passes. Claude turns it on with `gh pr merge <n> --auto --squash` and never merges directly.
- **Dependabot PRs are approved by the owner.** Dependabot has no Copilot, and its workflow runs cannot read the token.

## Consequences

- Hands-off depends on the owner's Copilot and on two owner tokens with expiry dates: Claude's classic token and `GH_PR_TOKEN`. When one expires, PR creation or the review job fails loudly, and the owner regenerates it.
- Copilot is the only reviewer of hands-off PRs. Claude resolves the threads it answers, so a reason it gives for not changing something is checked only by Copilot's next review. That is why such reasons go in the PR description or the code, which Copilot can see, as well as in the thread. The owner can pull a ticket out of Ready or review merged PRs afterwards.
- At Max review effort, Copilot kept finding new edge cases on each round of PR #25. Review effort is set to Balanced so slices can converge. `docs/WORKFLOW.md`'s rule still applies: two rounds of disagreement on the same point go to the owner.
- A PR that changes the review workflow is still reviewed, because the copy already on `main` runs for it. But the PR's own new behaviour is not exercised until it merges, so the owner checks that change, for example on the next PR. The one exception was #25, which introduced the workflow: nothing on `main` could request its review, so the owner requested it by hand.
- ADR 0002's "no GitHub environments" refers to deployment. The `copilot-review` environment exists only to keep `GH_PR_TOKEN` on `main`.
