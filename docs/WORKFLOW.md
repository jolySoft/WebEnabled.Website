# Workflow: one slice, one branch, one PR

This is the repeatable loop for every piece of functionality. It applies equally to Claude and to a human. The project skill `.claude/skills/slice/SKILL.md` encodes it for Claude.

```
  main ──┬─────────────────────────────────── auto-merge when gates pass ──▶ main ──▶ production
         │                                                     ▲
         └─ slice/NN-name                                      │
              1 preflight                                      │
              2 feature doc (acceptance criteria)              │
              3 RED      test(...)    failing test committed   │
              4 GREEN    feat(...)    minimum code to pass     │
              5 REFACTOR refactor(...) tests stay green        │
                 (repeat 3-5 per acceptance criterion)         │
              6 npm run verify   (same gates as CI)            │
              7 self-review: /code-review, /simplify           │
              8 docs: feature doc, BUILD_PLAN status, README   │
              9 push + open PR ──▶ CI, preview deploy, smoke,  │
                                   Copilot review and approval ┘
             10 see it through: answer review, confirm production
```

## Definition of done

A slice is done when all of these hold:

- Every acceptance criterion in its feature doc is ticked and proved by a test (or a marked manual check).
- Its PR is merged to `main` with every gate in `docs/CI.md` green and every review thread resolved.
- A production deploy that includes that merge succeeded and its smoke check passed (see "Concurrency" in `docs/CI.md`). A slice that is merged but not deployed is not done.
- Its issue is closed and its board card is in Done. `docs/BUILD_PLAN.md` marks it `done`.

## 1. Preflight

- No other slice PR is open. Only PRs from `slice/` branches count; Dependabot or other PRs do not block:

  ```
  gh pr list --state open --json number,headRefName --jq '.[] | select(.headRefName | startswith("slice/"))'
  ```

  If this prints anything, stop and say so.
- `git switch main && git pull --ff-only`, working tree clean.
- Once slice 01 has merged and deployed: `npm ci` and `npm run verify` pass on `main`, and the last CI run on `main`, including the production deploy and smoke check, succeeded. If `main` is red, fixing it is the next piece of work, not the slice. **Bootstrap exception:** slice 01 skips this check, because it creates the lockfile, `verify` and the deployment. It still has to meet the full definition of done.
- Take the top ticket in the board's **Ready** column, unless the user named a slice. If Ready is empty, stop and say so. Backlog tickets are not started until the owner moves them to Ready.
- Create the branch: `git switch -c slice/NN-short-name`.
- Find the slice's issue (`gh issue list --label slice`) and move its card to In progress (see "Project board" below).

## 2. Feature doc first

Copy `docs/features/_TEMPLATE.md` to `docs/features/NN-short-name.md`. Fill in the goal, the spec sections it implements, and numbered acceptance criteria. Each criterion must be checkable by an automated test, or explicitly marked as a manual check with the reason. Commit it: `docs(slice-NN): feature doc`.

Set the slice's status in `docs/BUILD_PLAN.md` to `in progress` in the same commit.

## 3 to 5. Red, green, refactor

For each acceptance criterion, smallest first:

- **Red.** Write one test that fails for the right reason (an assertion failure, not a syntax or import error, wherever practical). Run it and confirm it fails. Commit: `test(scope): ...`.
- **Green.** Write the least code that makes it pass. Run the whole unit suite. Commit: `feat(scope): ...` or `fix(scope): ...`.
- **Refactor.** Remove duplication, improve names, extract helpers, with every test green after each change. Commit: `refactor(scope): ...`. Skip the commit if there was nothing worth changing.

The red commits will fail the test gate if checked out on their own. That is intended: the history shows the test existed before the code. Only push once the branch tip is green.

Which kind of test:

| Kind | Tool | Use for |
|---|---|---|
| Unit | Vitest | Pure logic: parser, routing table, content loading, tab state |
| Component | Vitest + React Testing Library | Rendering and interaction of one component, queried by role and label |
| End to end | Playwright | Whole-site behaviour in a real browser: URLs, history, keyboard, touch viewport, accessibility scan |

Prefer the lowest level that proves the criterion. Every slice that changes what a visitor sees should add or extend at least one end-to-end test.

## 6. Local gates

`npm run verify` must pass. It runs, in order: format check, lint, typecheck, unit and component tests with coverage thresholds, build, and end-to-end tests against the built site. These are the same gates CI runs (see `docs/CI.md`), so a green `verify` should mean a green pipeline.

## 7. Self-review

Before pushing, Claude runs the built-in `/code-review` on the branch diff and `/simplify` for cleanups, and addresses what is real. Any fix follows the same red, green, refactor rule if it changes behaviour.

## 8. Documentation

- Feature doc: tick off acceptance criteria, note decisions and anything deferred.
- `docs/BUILD_PLAN.md`: set the slice status to `in review` and add the PR number.
- `README.md`: update if setup, commands or structure changed.
- ADR in `docs/adr/` for any decision someone would later ask "why?" about.

Commit: `docs(slice-NN): ...`.

## 9. Push and open the PR

```
git push -u origin slice/NN-short-name
gh pr create --base main --title "Slice NN: <name>" --body-file <filled template>
```

Then move the slice's card to In review and turn on auto-merge: `gh pr merge <n> --auto --squash` (once hands-off merging is set up; see `docs/CI.md`). GitHub merges only when every required gate passes. The PR body follows `.github/pull_request_template.md`: `Closes #<issue>`, summary, link to the feature doc, acceptance criteria checklist, how to verify locally, screenshots for visual changes, and anything deferred.

## 10. See it through

Report the PR URL and a short summary to the user. Then, until the PR is merged:

- Fix CI failures, and fix or answer every Copilot comment (see "Review" below). Fixes are new commits on the same branch (no force-push), test-first where behaviour changes.
- Claude never merges by hand and never bypasses a rule. GitHub's auto-merge merges when the gates pass. Before hands-off merging is set up, the owner merges.

After the merge, check that the production deploy and smoke check on `main` passed. If they failed, fixing `main` is the next piece of work. Do not take another ticket until it is fixed. If they passed, the slice is done (see "Definition of done"). The next slice's first commit marks it `done` in `docs/BUILD_PLAN.md`.

Do not start the next slice in the same run unless running hands-off (see "Hands-off merging" in `docs/CI.md`). Even then, take only a Ready ticket, and only once the previous one is done.

## Project board

Every slice has an issue (label `slice`, made from `.github/ISSUE_TEMPLATE/slice.md`) on the [Web3nabled Website project](https://github.com/users/jolySoft/projects/3). The issue is a short tracker. `docs/BUILD_PLAN.md` and the feature doc stay the source of truth.

| When | Board status | How |
|---|---|---|
| Issue created | Backlog | When it is added to the board |
| Ready to build | Ready | The owner moves it. Claude takes the top Ready ticket; no human step after this |
| Branch created (step 1) | In progress | The command below |
| PR opened (step 9) | In review | The command below. The PR body says `Closes #<issue>` |
| PR merged and deployed | Done | GitHub closes the issue and the board's "Item closed" workflow sets Done. If the production deploy fails, Claude moves the card back to In progress |

Moving a card (Status field option IDs: Backlog `f75ad846`, Ready `775d198d`, In progress `47fc9ee4`, In review `df73e18b`, Done `98236657`):

```
ITEM=$(gh project item-list 3 --owner jolySoft --format json --limit 200 \
  --jq '.items[] | select(.content.number == <issue>) | .id')
gh project item-edit --id "$ITEM" --project-id PVT_kwHOAENw5M4BuNrk \
  --field-id PVTSSF_lAHOAENw5M4BuNrkzhsTOLY --single-select-option-id <option id>
```

New slices (for example the deployment slices) get a section in `docs/BUILD_PLAN.md` and an issue from the template, added to the board as Backlog.

## Review

GitHub Copilot reviews every PR, following `.github/copilot-instructions.md`, and approves when it finds nothing high or medium. Claude's PRs get their review from the **Copilot review** workflow, because the ruleset only requests one for authors with Copilot (see "Copilot code review" in `docs/CI.md`). Its job, **Copilot review of head**, passes only once Copilot has reviewed the current head commit. If it fails, Claude reports it rather than waiting indefinitely.

For each Copilot comment, Claude either fixes it in a new commit (test-first if behaviour changes) or replies with the reason for not changing it. In both cases Claude replies on the thread and resolves it. Copilot cannot see thread replies, so a reason for not changing something also goes in the PR description or the code, where the next review sees it. Each push triggers a fresh review; after a round with replies only and no push, Claude first waits for any Copilot review in progress to finish, so the new request is not absorbed by a review that started before the explanation was added, then re-runs the latest **Copilot review** workflow run to get one. Approval means a submitted `APPROVED` review on the current head commit, nothing else. Once hands-off merging is set up, that approval plus green gates merges the PR (see `docs/CI.md`). Until then the owner merges.

## When things go wrong

- **The slice is bigger than planned.** Stop, propose a split in `docs/BUILD_PLAN.md`, and ship the first part.
- **The plan or spec is wrong or ambiguous.** Ask the user. Do not guess at product behaviour; record the answer in the feature doc. When running hands-off, comment the question on the issue, move the card back to Backlog, and stop.
- **Copilot and Claude disagree after two rounds on the same thread.** Stop and comment on the PR for the owner. Do not resolve that thread.
- **CI fails but `verify` passed locally.** Treat it as a bug in `verify` or in CI parity and fix that too.
