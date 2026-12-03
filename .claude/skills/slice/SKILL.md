---
name: slice
description: Build the next slice of the Web3nabled site from docs/BUILD_PLAN.md using the repo's branch, red-green-refactor, docs and PR workflow, then stop for review. Use when the user asks for "the next slice", "the next feature", "carry on with the build", or names a slice number or name from the build plan.
---

# Build one slice

You are running the loop defined in `docs/WORKFLOW.md`. Read `CLAUDE.md`, `docs/WORKFLOW.md` and `docs/BUILD_PLAN.md` before doing anything else. Those files are the source of truth; this skill is the checklist. If they disagree, follow the docs and point out the disagreement.

Work through the steps in order. Do not skip a step silently: if one cannot be done, say why.

## 1. Preflight (stop on any failure)

1. `gh auth status` works. If `gh` is missing or unauthenticated, stop and ask the user to install it or run `! gh auth login`.
2. `gh pr list --state open --json number,headRefName --jq '.[] | select(.headRefName | startswith("slice/"))'` prints nothing. It lists only open PRs from `slice/` branches. If it prints one, report it and stop: the previous slice is still under review.
3. `git status` is clean. `git switch main && git pull --ff-only`.
4. Baseline on `main`, once slice 01 has merged and deployed: `npm ci && npm run verify` passes, and the last CI run on `main` (`gh run list --branch main --workflow ci.yml --limit 1`), including the production deploy and smoke check, succeeded. If either fails, report it and stop. **Bootstrap exception:** when building slice 01 itself, skip this step because there is no lockfile, `verify` script or deploy yet. Slice 01 is still not done until its own `verify`, CI, preview and production deploy pass ("Definition of done" in `docs/WORKFLOW.md`).
5. Choose the slice: the one the user named, otherwise the top ticket in the board's Ready column (`gh project item-list 3 --owner jolySoft --format json --limit 200 --jq '.items[] | select(.status == "Ready") | .title'`, top first). If Ready is empty, stop and say so. Any slice marked `in review` whose PR is now merged gets marked `done` in this slice's first commit.
6. Confirm the slice and its scope in one or two lines to the user, then continue without waiting unless the scope is genuinely ambiguous.
7. `git switch -c slice/NN-short-name`.
8. Find the slice's issue (`gh issue list --label slice --state open`) and move its project card to In progress, using the command in "Project board" in `docs/WORKFLOW.md`. If the issue is missing, create it from `.github/ISSUE_TEMPLATE/slice.md` and add it to the board.

## 2. Feature doc

Copy `docs/features/_TEMPLATE.md` to `docs/features/NN-short-name.md`. Fill in the goal, the spec sections, numbered acceptance criteria (each naming the test file that will prove it), and what is out of scope. Pull criteria from the build plan entry and the relevant `design_assets/SPEC.md` sections; check the reference HTML and PNGs in `design_assets/reference/` for anything visual.

Set the slice to `in progress` in `docs/BUILD_PLAN.md`. Commit: `docs(slice-NN): feature doc`.

## 3. Red, green, refactor (repeat per criterion)

- RED: write one failing test. Run it and confirm it fails for the expected reason. Commit `test(scope): ...`.
- GREEN: the minimum code to pass. Run the full unit suite. Commit `feat(scope): ...`.
- REFACTOR: tidy with tests green. Commit `refactor(scope): ...` if anything changed.

Tooling and configuration (slice 01's scaffold, CI files) are exempt from test-first, but the scaffold's first application code still starts with a failing test. Keep the slice under about 400 changed lines of hand-written code; if it is heading past that, stop and propose a split.

## 4. Verify and self-review

1. `npm run verify` passes. Fix anything that does not, test-first if behaviour changes.
2. Run the `code-review` skill on the branch diff and the `simplify` skill; address what is real and note anything you chose not to change.

## 5. Docs

Tick the acceptance criteria in the feature doc and add design notes and follow-ups. Set the slice to `in review` in `docs/BUILD_PLAN.md`. Update `README.md` if setup, scripts or layout changed. Add an ADR in `docs/adr/` for any lasting technical decision. Commit `docs(slice-NN): ...`.

## 6. Push and open the PR

1. `git push -u origin slice/NN-short-name`
2. Write the PR body from `.github/pull_request_template.md` into a file in the scratchpad, filling every section honestly (unchecked boxes stay unchecked), including `Closes #<issue>`.
3. `gh pr create --base main --head slice/NN-short-name --title "Slice NN: <name>" --body-file <file>`
4. Put the PR number into the build plan status table and the feature doc, commit `docs(slice-NN): link PR`, and push.
5. Move the slice's project card to In review.
6. Turn on auto-merge ("Hands-off merging" in `docs/CI.md`): `gh pr merge <n> --auto --squash`. Never merge directly and never use `--admin`.

## 7. See it through

Tell the user: the PR URL, a three-line summary, the preview URL, how to verify locally, and anything deferred.

Then, until the PR is merged: check the **Copilot review** workflow requested a review of the current head (see "Review" in `docs/WORKFLOW.md`), fix CI failures, and fix or answer every Copilot comment. A reason for not changing something also goes in the PR description, because Copilot cannot see thread replies. Copilot has approved only when its submitted review on the current head is `APPROVED`. Reply on each thread and resolve it, except where Copilot and you still disagree after two rounds; leave that thread open and comment for the owner. Never merge by hand: auto-merge merges once Copilot approves the head and every check passes. If it stalls (Copilot withholds approval after two rounds, or a gate fails for a reason outside the slice), report it to the owner.

After the merge, check the production deploy and smoke check on `main` (`gh run list --branch main --limit 1`). If they passed, the slice is done. If they failed, move the card back to In progress and report it; fixing `main` comes before any new ticket.

Do not start the next slice in the same turn unless the user has asked for hands-off running. Even then, take only a Ready ticket.
