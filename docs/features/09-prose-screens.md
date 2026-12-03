# Slice 09: Prose screens

Status: in review
Branch: `slice/09-prose-screens`
Issue: #12
PR: #40
Spec sections: §7 (screens), §9 (heading prefixes), §11 (content); `reference/html/about.html`, `reference/html/contact-cv-error.html`; ADR 0005

## Goal

`about`, `contact` and `cv` print real content in the main terminal: Jol's bio and how he works, the contact links, and the CV summary, formatted from Markdown.

## Acceptance criteria

1. [x] The loader renders Markdown bodies of `about.md` and `cv.md` to HTML at build time, and reads `about.md`'s optional `next` list of commands. (unit: `src/content/loadContent.test.ts`)
2. [x] `about` prints a `# about` title (from the `title` field), the body as formatted text with `##` headings, and a "next" row of the commands from `next`, each of which must be a real command. (component: `src/terminal/Terminal.test.tsx`)
3. [x] `contact` prints one row per link: the label, then the text as an ordinary `<a>` to the link's `href`. (component: `src/terminal/Terminal.test.tsx`)
4. [x] `cv` prints the CV summary as formatted text. (component: `src/terminal/Terminal.test.tsx`)
5. [x] When the content is missing, each prints an empty state instead: `about: nothing here yet.`, and the same for `contact` and `cv`. (component: `src/terminal/Terminal.test.tsx`)
6. [x] Headings show a `#` or `##` prefix in the accent colour, and spacing follows the references: home and about sit 24 px below their echo, about's title 8 px above its text, and short output 8 px below its echo. (e2e: `e2e/screens.spec.ts`)
7. [x] In a real browser the three screens show the real content and pass the axe scan. (e2e: `e2e/screens.spec.ts`, `e2e/accessibility.spec.ts`)

## Out of scope

- `services`, `clients` and `writing` lists, and `cv --download` (slice 09b).
- Tappable commands in the "next" row (slice 11): they are text until then.
- Markdown in tab screens (slice 10).

## Design notes

- **Split.** The original slice 09 covered six screens and the CV download. The lists and `cv --download` moved to slice 09b (#39, Backlog).
- **ADR 0005.** Markdown is rendered to HTML at build time with `marked`, once per content file in the loader, so slice 10's models can use it too. `marked` is a dev dependency and never reaches the browser. Content is trusted (the owner's, reviewed in PRs), so the HTML is not sanitised.
- **Headings.** The page has one `h1`, the visually hidden "Web3nabled". Screen titles are `h2`s styled like the reference's `h1`, and Markdown headings move down a level (`##` becomes `h3`). The `#` and `##` prefixes come from CSS `::before`, in the accent colour, so the Markdown stays plain.
- **Spacing.** The references disagree on the gap after an echo: 24 px in `home.html` and `about.html`, 8 px in `contact-cv-error.html`. Each screen follows its own reference, and a browser test measures them.
- **`next`.** Read only for `about.md`. It may be empty, and every entry must parse as a command, so a typo fails the build instead of showing a dead command. The commands are text until slice 11 makes them tappable.
- **Empty states.** `about: nothing here yet.` and the same for `contact` (also when it lists no links) and `cv`.
- **Links.** Ordinary `<a>` elements, accent and bold, styled site-wide in `global.css`.
- **Tests.** Unit and component tests went red first. The browser tests for style and spacing went red before the CSS. The "not available yet" tests now use `help`, which stays unbuilt until slice 06b.
- **Self-review.** `/code-review` found four real issues:
  - home's banner and about's title were spaced differently from the references;
  - `contact` with no links printed nothing;
  - `next: []` failed the build, and a typo in `next` passed.

  It also found nits, all fixed: repeated `h1`s, content-based React keys, the bare `a {}` rule in a component stylesheet, the `.next` row's alignment, and the README on `cv.md`. Everything was fixed test-first, except the README. `/simplify` applied: HTML rendered once in the loader, `Page.body` dropped, one component per page shape with empty states decided in `Output`, grouped CSS, and a stable not-yet-built command in tests.

## How to verify locally

```
npm ci
npm run verify
npm run dev   # type about, contact and cv
```

## Deferred / follow-ups

- Slice 09b: the `services`, `clients` and `writing` lists, and `cv --download`.
- `yaml` is in `dependencies` but, like `marked`, only runs at build time; move it to `devDependencies` in a tooling change.
