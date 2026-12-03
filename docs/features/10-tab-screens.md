# Slice 10: Tab screens

Status: done
Branch: `slice/10-tab-screens`
Issue: #13
PR: #41
Spec sections: §7 (screens), §9; `reference/html/service.html`, `reference/html/client.html`, `reference/html/project.html`

## Goal

The screens that open in tabs show their content: one service with the projects tagged with it, one client with their projects, one project's case study, and one article.

## Acceptance criteria

1. [x] The loader renders service, client and article bodies, and each project section, to HTML. (unit: `src/content/loadContent.test.ts`)
2. [x] `services <name>` shows the service's `# name` title and body, then "projects tagged <name>" as numbered rows (title, client, year) across every client. With none, it says `No projects tagged <name> yet.` (component: `src/terminal/Terminal.test.tsx`)
3. [x] `clients <client>` shows the client's title, a `sector · years · role` line and body, the ASCII logo when the client has one (one `role="img"` element named "<client> logo"), then "projects" as numbered rows (title, services, year). With none, it says `No projects listed yet.` (component: `src/terminal/Terminal.test.tsx`)
4. [x] `clients <client>/<project>` shows the project's title, a `client · services · year · role` line, the sections present among "the problem", "what I did" and "the outcome" under `##` headings, then "more from <client>" rows for the client's other projects. (component: `src/terminal/Terminal.test.tsx`)
5. [x] `writing <slug>` shows the article in the project layout: title, date, then its body. (component: `src/terminal/Terminal.test.tsx`)
6. [x] Rows follow the reference grid (`2ch`, title, `28ch`, `8ch`, 2ch apart) and are at least 36 px tall. (e2e: `e2e/tab-screens.spec.ts`)
7. [x] In a real browser the service, client and project screens show the real content, and the axe scan is clean. (e2e: `e2e/tab-screens.spec.ts`, `e2e/accessibility.spec.ts`)

## Out of scope

- Tappable rows and names (slice 11): they are text until then, and the reference's "Tap a project…" hints wait with them.
- The `writing` list and `services`/`clients` lists (slice 09b).
- Phone layout: two-line rows and no logo slot (slice 13).

## Design notes

- **Content.** The loader renders every body to HTML once (ADR 0005). Services, clients and articles carry `html`, and a project carries its three sections as HTML; the Markdown text is no longer kept.
- **Strict sections.** A project's text must sit under `the problem`, `what I did` or `the outcome`. Text before the first section, a heading other than these, or one used twice fails the build with a message naming the file. After Copilot found several Markdown edge cases in hand-written line splitting, sections are split from `marked`'s own lexer tokens at level-2 headings. Code blocks, indentation, closing hashes and multi-line link definitions follow Markdown, and each section is rendered with the whole body's link definitions. Headings inside a section become `h4` or lower.
- **Screens** (`src/terminal/tabScreens.tsx`). They share one numbered `Rows` list, labelled for screen readers by its visible label, and they follow the reference grid. `resolve(route, content)` in `routes.ts` finds a tab route's content. If it's gone, the screen falls back to `<command>: nothing here yet.` using the canonical command text.
- **Copy kept in code:** the three section headings (fixed by the content README as structure), the row labels ("projects tagged …", "projects", "more from …") and the "No projects … yet." empty states. They are interface chrome, like the system messages.
- **Logo.** A client's ASCII logo is one `role="img"` element named "<client> logo", in the accent colour, to the right of the details on wide screens.
- **Tests.** The component tests went red first. `e2e/tab-screens.spec.ts` loads the real content with the same loader, so a renamed client or project doesn't break it. It checks the row grid, a client, a project, prose spacing inside a tab, and axe on all three.
- **Self-review.** `/code-review` found two real bugs: a margin reset that stripped prose spacing inside tab screens, and project text outside the three sections being dropped silently. It found two nits: empty fields doubling `·`, and nested headings outranking the section. It also found two older issues: fence tracking, and a stale duplicate comment. All six were fixed, test-first except the comment. `/simplify` applied: `resolve`, one empty-state fallback, one row builder and grouped CSS. Skipped: shared test factories for services and articles (low value for two uses).

## How to verify locally

```
npm ci
npm run verify
npm run dev   # type services agile, clients newday, clients newday/psd2-mobile-api
```

## Deferred / follow-ups

- Rows and the project's client and service names become tappable in slice 11, along with the reference's "Tap a project…" hints.
- Phone layout: two-line rows and no logo slot (slice 13).
