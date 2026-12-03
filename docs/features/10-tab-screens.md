# Slice 10: Tab screens

Status: in progress
Branch: `slice/10-tab-screens`
Issue: #13
PR: #
Spec sections: §7 (screens), §9; `reference/html/service.html`, `reference/html/client.html`, `reference/html/project.html`

## Goal

The screens that open in tabs show their content: one service with the projects tagged with it, one client with their projects, one project's case study, and one article.

## Acceptance criteria

1. [ ] The loader renders service, client and article bodies, and each project section, to HTML. (unit: `src/content/loadContent.test.ts`)
2. [ ] `services <name>` shows the service's `# name` title and body, then "projects tagged <name>" as numbered rows (title, client, year) across every client. With none, it says `No projects tagged <name> yet.` (component: `src/terminal/Terminal.test.tsx`)
3. [ ] `clients <client>` shows the client's title, a `sector · years · role` line and body, the ASCII logo when the client has one (one `role="img"` element named "<client> logo"), then "projects" as numbered rows (title, services, year). With none, it says `No projects listed yet.` (component: `src/terminal/Terminal.test.tsx`)
4. [ ] `clients <client>/<project>` shows the project's title, a `client · services · year · role` line, the sections present among "the problem", "what I did" and "the outcome" under `##` headings, then "more from <client>" rows for the client's other projects. (component: `src/terminal/Terminal.test.tsx`)
5. [ ] `writing <slug>` shows the article in the project layout: title, date, then its body. (component: `src/terminal/Terminal.test.tsx`)
6. [ ] Rows follow the reference grid (`2ch`, title, `28ch`, `8ch`, 2ch apart) and are at least 36 px tall. (e2e: `e2e/tab-screens.spec.ts`)
7. [ ] In a real browser the service, client and project screens show the real content, and the axe scan is clean. (e2e: `e2e/tab-screens.spec.ts`, `e2e/accessibility.spec.ts`)

## Out of scope

- Tappable rows and names (slice 11): they are text until then, and the reference's "Tap a project…" hints wait with them.
- The `writing` list and `services`/`clients` lists (slice 09b).
- Phone layout: two-line rows and no logo slot (slice 13).

## Design notes

## How to verify locally

```
npm ci
npm run verify
npm run dev   # type services agile, clients newday, clients newday/psd2-mobile-api
```

## Deferred / follow-ups
