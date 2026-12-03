# Slice 05: Command parser

Status: in progress
Branch: `slice/05-command-parser`
Issue: #8
PR: #
Spec sections: §3 (where commands render), §4 (commands and routes), §5 (input matching, unknown commands)

## Goal

One pure module turns typed input into a command and maps every screen between its command and its URL, so the terminal (slice 06), URLs and history (slice 07) and tabs (slice 08) all share one definition of what the site's commands are.

## Acceptance criteria

1. [ ] Every screen in the §4 table maps to its URL path and back, and to its command text (`clients acme/billing-rebuild` ↔ `/clients/acme/billing-rebuild`). Paths ignore a trailing slash and letter case; unknown paths and unknown slugs map to nothing. (unit: `src/commands/routes.test.ts`)
2. [ ] Input is trimmed, matched case-insensitively and tolerates repeated spaces. `clients acme/billing-rebuild` and `clients acme billing-rebuild` give the same command. (unit: `src/commands/parseCommand.test.ts`)
3. [ ] Each §4 screen command parses to its screen, `cv --download` to the `/cv.pdf` download, and `help`, `back`, `close`, `clear` and `tab <n>` to built-ins. `tab` needs a whole number from 1. (unit: `src/commands/parseCommand.test.ts`)
4. [ ] Arguments are checked against the known service, client, project and article slugs from the content (slice 04); unknown slugs and extra words are unknown commands. (unit: `src/commands/parseCommand.test.ts`)
5. [ ] Unknown input returns the trimmed input as typed and, when one exists, the closest valid command within an edit distance of two. (unit: `src/commands/parseCommand.test.ts`, `src/commands/editDistance.test.ts`)
6. [ ] Each screen says where it renders: the main terminal or a tab (§4 "Where"). (unit: `src/commands/routes.test.ts`)
7. [ ] CI's Playwright install steps time out instead of hanging. (CI: `.github/workflows/ci.yml`; manual: file review)

## Out of scope

- Printing anything: echo, output and the unknown-command message are slice 06.
- Pushing URLs, document titles and history are slice 07; tabs are slice 08.
- Tab completion is slice 12.

## Design notes

- The reference `contact-cv-error.html` suggests `clients` for `projets`, which is well beyond an edit distance of two. The spec wins on behaviour (CLAUDE.md), so the parser follows §5: no suggestion is given for `projets`.

## How to verify locally

```
npm ci
npm run verify
```

## Deferred / follow-ups
