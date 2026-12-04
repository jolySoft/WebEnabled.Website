# Slice 09b: List screens and the CV download

Status: in progress
Branch: `slice/09b-list-screens`
Issue: #39
PR: #
Spec sections: §4 (commands), §7 (`reference/html/services-list.html`, `clients-list.html`), §11 (content, empty states)

## Goal

`services`, `clients` and `writing` print their lists in the main terminal, so a visitor can see every service and client and tap through to one. `cv --download` downloads the CV when `cv.pdf` is in the content folder.

## Acceptance criteria

1. [ ] `lists.md` gives each list an `intro`, a `footnote` and an `empty` line; `{count}` in them becomes the number of items. Missing fields fail the build; a missing file leaves the lists without them. (unit: `src/content/loadContent.test.ts`)
2. [ ] The content plugin notices `cv.pdf`, marks it in the content, copies it into the build and serves it in development. (unit: `vite-plugins/content.test.ts`)
3. [ ] `services` prints the intro, one tappable row per service (name and summary, in order) and the footnote. (component: `src/terminal/Terminal.test.tsx`)
4. [ ] `clients` prints the intro, one numbered, tappable row per client (name, sector, project count, years) and the footnote. `writing` prints its articles the same way (title, summary, date). With nothing to list, each prints its `empty` line. (component: `src/terminal/Terminal.test.tsx`)
5. [ ] `cv --download` downloads `/cv.pdf` and prints a link to it when the file exists, and an empty state when it doesn't. In help, `cv --download` is tappable. (component: `src/terminal/Terminal.test.tsx`)
6. [ ] In a real browser the lists match the references, rows are 44 px tall on the phone, and the axe scan is clean. (e2e: `e2e/lists.spec.ts`, `e2e/phone.spec.ts`)

## Out of scope

- The CV PDF itself (an open item in SPEC §13).
- Articles (the writing section is planned for later; SPEC §13).

## Design notes

## How to verify locally

```
npm ci
npm run verify
npm run dev   # type services, clients, writing; tap a row
```

## Deferred / follow-ups
