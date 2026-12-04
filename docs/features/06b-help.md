# Slice 06b: Help

Status: in review
Branch: `slice/06b-help`
Issue: #35
PR: #47
Spec sections: §4 (commands and routes), §7 (`reference/html/command-set.html`), §11

## Goal

`help` prints every command: what it shows, its URL and where it opens, then the built-ins and the keys. The command, URL and "where" columns come from the parser, and the descriptions from content.

## Acceptance criteria

1. [x] The help table's rows are derived from the parser's routes, so they can't drift. Each screen gives its command (`services <name>`), URL (`/services/:name`) and where it opens (inline or tab), plus `cv --download` as a file and the built-ins `help`, `back`, `close`, `clear` and `tab <n>`. (unit: `src/commands/help.test.ts`)
2. [x] `help.md` gives a description for each of those commands, a line for the keys, and a Markdown footnote. A missing or unknown command fails the build. (unit: `src/content/loadContent.test.ts`)
3. [x] `help` prints the table (command, shows, url, where), the built-ins, the keys line and the footnote. Commands without placeholders are tappable. Without `help.md` it prints an empty state. (component: `src/terminal/Terminal.test.tsx`)
4. [x] In a real browser the table follows the reference. On the phone it drops the url and where columns. The axe scan is clean. (e2e: `e2e/help.spec.ts`)

## Out of scope

- A URL for `help`: built-ins have none (§4).

## Design notes

- **Rows from the parser** (`src/commands/help.ts`). One route of each kind, with placeholder slugs, goes through `routeToCommand`, `routeToPath` and `placement`. That gives `services <name>`, `/services/:name` and `tab`, so the table can't drift from the commands. The built-ins are the parser's own plus `tab <n>`. `helpCommands` is the one list that `help.md` validation, completion's command names and the tests share. This also removes the duplicated name list left in slice 12's `complete.ts`.
- **Descriptions from content.** `help.md` maps each command to what it shows, adds the keys line, and its body is the footnote. The build fails on a missing command, an unknown command, or a bad entry (named).
- **Tappable** where it makes sense: commands without placeholders are buttons. `cv --download` stays text until slice 09b makes it work.
- **Phone.** The table keeps command and shows, and drops url and where.
- **Copy kept in code:** the column headers, the built-ins caption and the `Tab ↑ ↓` label are interface chrome, like the other system text. The descriptions, keys line and footnote are content.
- **Tests.** Unit and component tests went red first. The help browser test was written after the component drove the screen, except its muted-text checks, which went red first.
- **Self-review.** `/code-review` raised five nits, all fixed except the copy point (above): a separate built-ins list, a download offered before it works, `file` and the footnote not muted, and noisy errors for a malformed entry. `/simplify` applied the shared `helpCommands`, including completion's names.

## How to verify locally

```
npm ci
npm run verify
npm run dev   # type help
```

## Deferred / follow-ups

- `cv --download` becomes tappable in help with slice 09b.
