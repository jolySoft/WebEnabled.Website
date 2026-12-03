# Slice 05: Command parser

Status: in review
Branch: `slice/05-command-parser`
Issue: #8
PR: #34
Spec sections: §3 (where commands render), §4 (commands and routes), §5 (input matching, unknown commands)

## Goal

One pure module turns typed input into a command and maps every screen between its command and its URL, so the terminal (slice 06), URLs and history (slice 07) and tabs (slice 08) all share one definition of what the site's commands are.

## Acceptance criteria

1. [x] Every screen in the §4 table maps to its URL path and back, and to its command text (`clients acme/billing-rebuild` ↔ `/clients/acme/billing-rebuild`). Paths ignore a trailing slash and letter case; unknown paths and unknown slugs map to nothing. (unit: `src/commands/routes.test.ts`)
2. [x] Input is trimmed, matched case-insensitively and tolerates repeated spaces. `clients acme/billing-rebuild` and `clients acme billing-rebuild` give the same command. (unit: `src/commands/parseCommand.test.ts`)
3. [x] Each §4 screen command parses to its screen, `cv --download` to the `/cv.pdf` download, and `help`, `back`, `close`, `clear` and `tab <n>` to built-ins. `tab` needs a whole number from 1. (unit: `src/commands/parseCommand.test.ts`)
4. [x] Arguments are checked against the known service, client, project and article slugs from the content (slice 04); unknown slugs and extra words are unknown commands. (unit: `src/commands/parseCommand.test.ts`)
5. [x] Unknown input returns the trimmed input as typed and, when one exists, the closest valid command within an edit distance of two. (unit: `src/commands/parseCommand.test.ts`, `src/commands/editDistance.test.ts`)
6. [x] Each screen says where it renders: the main terminal or a tab (§4 "Where"). (unit: `src/commands/routes.test.ts`)
7. [x] CI's Playwright install steps time out instead of hanging. (CI: `.github/workflows/ci.yml`; manual: file review)

## Out of scope

- Printing anything: echo, output and the unknown-command message are slice 06.
- Pushing URLs, document titles and history are slice 07; tabs are slice 08.
- Tab completion is slice 12.

## Design notes

- `src/commands/` is pure and has no UI. `routes.ts` holds the one rule tying commands to paths (`commandToPath`, `pathToCommand`; §4), every screen (`allRoutes`), path parsing and placement. `parseCommand.ts` normalises input, handles built-ins and otherwise turns the text into a path and asks `pathToRoute`. So typed commands and URLs can't disagree.
- Placement comes from path depth: one-word paths print in the main terminal, deeper ones open a tab (§3, §4).
- `knownSlugs(content)` reduces slice 04's `Content` to the slugs the parser checks.
- Suggestions use Levenshtein distance against every valid command, also comparing the input's canonical form, so a typo in the space-separated project form still matches. Short commands allow fewer edits (`min(2, ⌊length / 2⌋)`) so `ls`, `x` or `?` don't suggest `cv`. `tab 1` stands in for `tab <n>` as a suggestion.
- Accepted leniency: because typed spaces become slashes, slash forms such as `about/`, `services/agile` or `clients/acme/billing-rebuild` also work. They are harmless and not documented to visitors.
- `/clients/constructor` and similar property names are not clients: client lookup uses own keys only.

- The reference `contact-cv-error.html` suggests `clients` for `projets`, which is an edit distance of five. The spec wins on behaviour (CLAUDE.md), so the parser follows §5: no suggestion is given for `projets`.

## How to verify locally

```
npm ci
npm run verify
```

- Self-review. `/code-review` raised four nits: short inputs suggesting `cv`, no suggestion for `tab` near-misses, no suggestion for typos in the space form (all three fixed test-first), and the slash-form leniency (recorded above). `/simplify` applied: one place for the command-path rule, `allCommands` derived from `allRoutes`, and placement from path depth. Skipped: renaming the service route's `name` to `slug` to merge two short branches.
- Two test expectations were wrong when first written (an edit distance, and a suggestion for `tab`); each was corrected in the commit that made the tests pass, and the commit message says so.

## Deferred / follow-ups

- Tab completion (slice 12) can reuse `allCommands`, without the `tab 1` stand-in.
