# CLAUDE.md

Guidance for Claude Code (and humans) working in this repository.

## What this repo is

The Web3nabled website: a terminal-style personal company site built with React. The product spec is `design_assets/SPEC.md`; the design tokens, fonts, logo, content and reference screens all live under `design_assets/`. Where the spec and a reference screen disagree, the spec wins on behaviour and the reference wins on appearance.

## How work is done here (non-negotiable)

Work proceeds in small **slices**, listed in order in `docs/BUILD_PLAN.md` and tracked as issues on the project board. The board's **Ready** column is the queue: once the owner moves a ticket there, no human step is expected. Each slice follows the loop in `docs/WORKFLOW.md`, which is summarised here:

1. **One slice at a time.** Never start a slice while another slice's PR is open. Check with `gh pr list --state open --json number,headRefName --jq '.[] | select(.headRefName | startswith("slice/"))'` before starting; it lists only open PRs from `slice/` branches, so unrelated PRs (Dependabot, docs) do not block.
2. **Branch from an up-to-date `main`.** Name it `slice/NN-short-name` (for example `slice/01-scaffold`).
3. **Write the feature doc first** (`docs/features/NN-short-name.md`, from `docs/features/_TEMPLATE.md`) with acceptance criteria taken from the build plan and the spec.
4. **Red, green, refactor, as separate commits.** A failing test is committed before the code that makes it pass. Refactor only with the tests green.
5. **Run the local gates** with `npm run verify` before pushing. It runs the same checks as CI.
6. **Update the docs**: the feature doc, the slice's status in `docs/BUILD_PLAN.md`, and `README.md` if anything about running the project changed.
7. **Push and open a PR** using `.github/pull_request_template.md`, with `Closes #<slice issue>` so the project board tracks it (see "Project board" in `docs/WORKFLOW.md`). Turn on auto-merge with `gh pr merge <n> --auto --squash` ("Hands-off merging" in `docs/CI.md`, ADR 0003).
8. **See it through.** Fix CI failures and fix or answer every Copilot comment until GitHub merges the PR. Then confirm the production deploy passed. A slice is done only when it is deployed ("Definition of done" in `docs/WORKFLOW.md`).

The project skill `.claude/skills/slice/SKILL.md` runs this loop. Invoke it when the user asks for "the next slice", "the next feature", or names a slice.

## Rules

- Claude never merges a PR by hand, never bypasses a ruleset, never pushes to `main`, and never force-pushes a branch that has an open PR without asking. Merging is GitHub auto-merge, gated by CI, deployment, smoke checks and Copilot's approval (`docs/CI.md`).
- Claude never starts a ticket that is not in Ready, and never starts one while `main`'s last production deploy is failing.
- No production code without a failing test that requires it. Configuration, tooling and documentation are exempt but must be covered by a CI gate where one makes sense.
- Keep slices small enough to review in one sitting. If a slice grows past roughly 400 changed lines of non-generated code, stop and propose splitting it.
- If the plan turns out to be wrong, change `docs/BUILD_PLAN.md` in the same PR and say so in the PR description. Record significant technical decisions as ADRs in `docs/adr/`.
- Content is never hard-coded in components; it comes from `design_assets/content/` (spec section 11).
- Fonts are self-hosted from `design_assets/fonts/`; never load fonts from a CDN.

## Commands

These exist from slice 01 onward (see `README.md` for the authoritative list):

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm test` | Unit and component tests (Vitest), watch mode locally |
| `npm run test:e2e` | Browser and accessibility tests (Playwright) against `dist/`; run `npm run build` first |
| `npm run lint` | ESLint |
| `npm run format` / `format:check` | Prettier write / check |
| `npm run typecheck` | `tsc -b` (app, Vite and Playwright configs, e2e specs) |
| `npm run build` | Production build |
| `npm run verify` | Every CI gate, in CI order. Must pass before pushing |

## Commit messages

Conventional Commits, with the TDD phase visible:

- `test(parser): add failing test for unknown command suggestion` (red)
- `feat(parser): suggest closest command within edit distance 2` (green)
- `refactor(parser): extract levenshtein helper` (refactor)
- `docs(slice-05): feature doc and plan status`
- `ci: ...`, `chore: ...`, `build: ...` for tooling
