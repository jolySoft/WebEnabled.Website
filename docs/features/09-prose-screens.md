# Slice 09: Prose screens

Status: in progress
Branch: `slice/09-prose-screens`
Issue: #12
PR: #
Spec sections: §7 (screens), §9 (heading prefixes), §11 (content); `reference/html/about.html`, `reference/html/contact-cv-error.html`; ADR 0005

## Goal

`about`, `contact` and `cv` print real content in the main terminal: Jol's bio and how he works, the contact links, and the CV summary, formatted from Markdown.

## Acceptance criteria

1. [ ] The loader renders Markdown bodies of `about.md` and `cv.md` to HTML at build time, and reads `about.md`'s optional `next` list of commands. (unit: `src/content/loadContent.test.ts`)
2. [ ] `about` prints a `# about` title (from the `title` field), the body as formatted text with `##` headings, and a "next" row of the commands from `next`. (component: `src/terminal/Terminal.test.tsx`)
3. [ ] `contact` prints one row per link: the label, then the text as an ordinary `<a>` to the link's `href`. (component: `src/terminal/Terminal.test.tsx`)
4. [ ] `cv` prints the CV summary as formatted text. (component: `src/terminal/Terminal.test.tsx`)
5. [ ] When the content is missing, each prints an empty state instead: `about: nothing here yet.`, and the same for `contact` and `cv`. (component: `src/terminal/Terminal.test.tsx`)
6. [ ] Headings show a `#` or `##` prefix in the accent colour, and spacing follows the references: 8 px between an echo and its output. (e2e: `e2e/screens.spec.ts`)
7. [ ] In a real browser the three screens show the real content and pass the axe scan. (e2e: `e2e/screens.spec.ts`, `e2e/accessibility.spec.ts`)

## Out of scope

- `services`, `clients` and `writing` lists, and `cv --download` (slice 09b).
- Tappable commands in the "next" row (slice 11): they are text until then.
- Markdown in tab screens (slice 10).

## Design notes

- ADR 0005: Markdown is rendered at build time with `marked`.

## How to verify locally

```
npm ci
npm run verify
npm run dev   # type about, contact and cv
```

## Deferred / follow-ups
