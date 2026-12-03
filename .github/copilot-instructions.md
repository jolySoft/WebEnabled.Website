# Copilot instructions

## The project

Web3nabled is a terminal-style personal company site built with React, Vite and strict TypeScript. The product spec is `design_assets/SPEC.md` ("§n" below refers to its sections). Work arrives as small **slices** listed in `docs/BUILD_PLAN.md`. Each slice is one branch (`slice/NN-short-name`), one feature doc (`docs/features/NN-short-name.md`) and one PR. The process is in `docs/WORKFLOW.md` and `CLAUDE.md`. Most PRs are written by Claude Code and merge automatically when CI, the Cloudflare preview deploy and smoke check pass and you approve.

## Reviewing a pull request

Review against the slice's feature doc and acceptance criteria, not against later slices. Things that belong to a later slice (see `docs/BUILD_PLAN.md`) are out of scope and are not defects.

Check, in priority order:

1. **Correctness.** Bugs, unhandled edge cases, behaviour that contradicts the spec or the feature doc's acceptance criteria.
2. **Tests prove the criteria.** Every acceptance criterion has a test that would fail without the change. Tests query by role and label (React Testing Library), not by class names or test IDs, where practical. No skipped or focused tests (`.skip`, `.only`).
3. **Project rules** (from `CLAUDE.md`):
   - Content is never hard-coded in components. It comes from `design_assets/content/` (§11).
   - Fonts are self-hosted from `design_assets/fonts/`. Nothing is loaded from a CDN.
   - `design_assets/` is source material. Code must not modify it.
   - Slices stay under roughly 400 changed lines of hand-written code.
4. **Accessibility of the site** (§12). Semantic elements, labelled inputs, visible focus, `prefers-reduced-motion` respected, nothing reachable only by mouse or only by keyboard. §12 applies to the site users visit, not to repository files such as `README.md` or `docs/`.
5. **Docs kept in step.** The feature doc's criteria are ticked, `docs/BUILD_PLAN.md` status is updated, and `README.md` changes when scripts or setup change.

Do not comment on:

- Formatting or import order. Prettier and ESLint enforce these in CI.
- The red, green, refactor commit sequence. A `test(...)` commit that fails on its own is intended; only the branch tip must be green.
- Wording preferences in docs, unless the text is wrong or misleading.
- Repository settings you cannot see (rulesets, secrets, environments, Copilot or Actions settings). Where a change depends on them, trust the evidence in the PR description and do not withhold approval to have the owner confirm them.

### Severity

Write each comment as: what is wrong, the concrete case where it goes wrong, and a suggested fix, labelled with one of these severities. When in doubt between two, choose the lower.

- **High:** a bug, data loss, a security hole, or an accessibility blocker in the site, or a CI or workflow change that lets unreviewed or failing code reach `main` or production.
- **Medium:** behaviour that contradicts the spec or the feature doc's acceptance criteria, an acceptance criterion with no test, or a factual error in docs that would mislead someone following the process.
- **Low:** everything else. That includes clarity, naming, maintainability, README presentation, and failure cases that need an unusual sequence of events, such as a manual re-run of an old run or two events racing.

**Do not post low-severity comments.** If you find low issues, list them in one short line each in the review summary, marked as not blocking.

## Approving

When you are allowed to approve pull requests in this repository:

- **Approve** when you find no high or medium issues in the current head of the PR. Low issues never block approval: a review with only low findings is an approval.
- Every PR gets either an approval or at least one specific high or medium comment. Do not leave a review that withholds approval without saying what would change your mind.
- **Do not approve** when a high or medium issue is open, when CI is failing, or when the PR changes behaviour without a test.
- When re-reviewing after new pushes, check whether the new commits fix your earlier comments. Do not repeat comments that were resolved or answered with a reason, unless the new code reintroduces the problem.

Your approval is the only review before merge. With green CI, deploy and smoke checks, it lets GitHub auto-merge the PR, so approve only when you would be happy for the change to go live. When Claude declines a suggestion, it explains why in the PR description or in the code, because replies on your threads are not visible to you. Check that reasoning: if it is wrong, raise the issue again in a new comment rather than approving.
