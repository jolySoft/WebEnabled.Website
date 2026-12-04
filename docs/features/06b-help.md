# Slice 06b: Help

Status: in progress
Branch: `slice/06b-help`
Issue: #35
PR: #
Spec sections: §4 (commands and routes), §7 (`reference/html/command-set.html`), §11

## Goal

`help` prints every command: what it shows, its URL and where it opens, then the built-ins and the keys. The command, URL and "where" columns come from the parser, and the descriptions from content.

## Acceptance criteria

1. [ ] The help table's rows are derived from the parser's routes, so they can't drift. Each screen gives its command (`services <name>`), URL (`/services/:name`) and where it opens (inline or tab), plus `cv --download` as a file and the built-ins `help`, `back`, `close`, `clear` and `tab <n>`. (unit: `src/commands/help.test.ts`)
2. [ ] `help.md` gives a description for each of those commands, a line for the keys, and a Markdown footnote. A missing or unknown command fails the build. (unit: `src/content/loadContent.test.ts`)
3. [ ] `help` prints the table (command, shows, url, where), the built-ins, the keys line and the footnote. Commands without placeholders are tappable. Without `help.md` it prints an empty state. (component: `src/terminal/Terminal.test.tsx`)
4. [ ] In a real browser the table follows the reference. On the phone it drops the url and where columns. The axe scan is clean. (e2e: `e2e/help.spec.ts`)

## Out of scope

- A URL for `help`: built-ins have none (§4).

## Design notes

## How to verify locally

```
npm ci
npm run verify
npm run dev   # type help
```

## Deferred / follow-ups
