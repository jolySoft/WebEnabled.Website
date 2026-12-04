# Slice 09b: List screens and the CV download

Status: in review
Branch: `slice/09b-list-screens`
Issue: #39
PR: #48
Spec sections: §4 (commands), §7 (`reference/html/services-list.html`, `clients-list.html`), §11 (content, empty states)

## Goal

`services`, `clients` and `writing` print their lists in the main terminal, so a visitor can see every service and client and tap through to one. `cv --download` downloads the CV when `cv.pdf` is in the content folder.

## Acceptance criteria

1. [x] `lists.md` gives each list an `intro`, a `footnote` and an `empty` line, and clients a `projects` wording; `{count}` becomes the number of items and `{count client|clients}` the number with the right word. Missing fields fail the build; a missing file leaves the lists without them. (unit: `src/content/loadContent.test.ts`)
2. [x] The content plugin notices `cv.pdf`, marks it in the content, copies it into the build and serves it in development. (unit: `vite-plugins/content.test.ts`)
3. [x] `services` prints the intro, one tappable row per service (name and summary, in order) and the footnote. (component: `src/terminal/Terminal.test.tsx`)
4. [x] `clients` prints the intro, one numbered, tappable row per client (name, sector, project count, years) and the footnote. `writing` prints its articles the same way (title, summary, date). With nothing to list, each prints its `empty` line. (component: `src/terminal/Terminal.test.tsx`)
5. [x] `cv --download` downloads `/cv.pdf` and prints a link to it when the file exists, and an empty state when it doesn't. In help, `cv --download` is tappable, and the cv screen ends with a `cv --download` row (with `cv.md`'s `download` line) when there is a PDF. (component: `src/terminal/Terminal.test.tsx`)
6. [x] In a real browser the lists match the references, rows are 44 px tall on the phone, and the axe scan is clean. (e2e: `e2e/lists.spec.ts`, `e2e/phone.spec.ts`)

## Out of scope

- The CV PDF itself (an open item in SPEC §13).
- Articles (the writing section is planned for later; SPEC §13).

## Design notes

- **Content.** `lists.md` holds each list's intro, footnote and empty line (SPEC §11: "No clients listed yet."). `{count word|words}` gives "1 client" or "17 clients", so the copy is right at any count. Without `lists.md` a list still prints, named by its command, and an empty one says "nothing here yet".
- **Rows.** All three lists use the numbered rows from the tab screens. `Rows` gained an optional count column, an unnumbered form for services and a per-list grid class. Columns follow the references: services 12ch and the line, clients 2ch, 28ch, 20ch, 14ch and 12ch, and writing a 10ch date. On the phone, rows are two lines and at least 44 px, and the client's project count gives way.
- **The intro names the list.** It is the list's label (`aria-labelledby`), as "projects" is on the tab screens.
- **CV download.** The content plugin notes `cv.pdf` in the content, copies it into the browser build only, and serves it in development, where a missing file falls through to Vite's 404. `cv --download` clicks a download link once per printed entry and leaves the link in the scrollback. Without the PDF it prints the empty state. There is no PDF yet (SPEC §13), so in production it says "nothing here yet". The cv screen offers the download as its last row, as in `reference/html/contact-cv-error.html`, only when there is a PDF (after Copilot's review).
- **Output.** Every command that prints now has a screen. The last case is type-checked to be `close`, `clear` or `tab`, which never print.
- **Tests.** Unit and component tests went red first. The browser tests went red before the list CSS. The writing list's date column has no browser test, because the real content has no articles yet.
- **Self-review.** `/code-review` found two real issues, both fixed test-first: dates cut off in the writing list, and "1 clients" for a count of one. It also found nits, all fixed except one: the services intro stated a fixed count, `/cv.pdf` in development returned a 500 without the file, a PDF added later wasn't noticed, and the "not available yet" fallback was no longer tested. Kept: "Downloading cv.pdf." is system text like "nothing here yet", not content. `/simplify` applied services through `Rows`, `ListScreen` taking rows, the PDF path computed once, and shared margin and footnote rules.

## How to verify locally

```
npm ci
npm run verify
npm run dev   # type services, clients, writing; tap a row
```

## Deferred / follow-ups

- The CV PDF itself: add `design_assets/content/cv.pdf` and `cv --download` serves it.
- A browser test for the writing list's columns, once there is an article.
