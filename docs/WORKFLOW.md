# Workflow: one slice, one branch, one PR

This is the repeatable loop for every piece of functionality. It applies equally to Claude and to a human. The project skill `.claude/skills/slice/SKILL.md` encodes it for Claude.

```
  main ──┬──────────────────────────────────────────────── merge (human) ──▶ main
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
              9 push + open PR ───────▶ CI gates ──▶ review ───┘
             10 STOP. Wait for review and merge.
```

## 1. Preflight

- No other slice PR is open: `gh pr list --state open`. If one is, stop and say so.
- `git switch main && git pull --ff-only`, working tree clean.
- `npm ci` and `npm run verify` pass on `main` (from slice 01 onward). If `main` is red, fixing it is the next piece of work, not the slice.
- Pick the first slice in `docs/BUILD_PLAN.md` whose status is `todo`, unless the user named another.
- Create the branch: `git switch -c slice/NN-short-name`.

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

The PR body follows `.github/pull_request_template.md`: summary, link to the feature doc, acceptance criteria checklist, how to verify locally, screenshots for visual changes, and anything deferred.

## 10. Stop

Report the PR URL and a short summary to the user, then stop. Do not start the next slice.

While the PR is under review the user can type `/steward` to have Claude watch the PR and fix CI failures and review comments as they arrive. Claude never merges. Review fixes are new commits on the same branch (no force-push), still test-first where behaviour changes.

After the user merges, the next request for "the next slice" starts again at step 1, and preflight marks the merged slice `done` in `docs/BUILD_PLAN.md` as part of the next slice's first commit (or the user can do it in the merge).

## When things go wrong

- **The slice is bigger than planned.** Stop, propose a split in `docs/BUILD_PLAN.md`, and ship the first part.
- **The plan or spec is wrong or ambiguous.** Ask the user. Do not guess at product behaviour; record the answer in the feature doc.
- **CI fails but `verify` passed locally.** Treat it as a bug in `verify` or in CI parity and fix that too.
