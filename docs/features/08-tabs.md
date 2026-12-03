# Slice 08: Tabs

Status: in progress
Branch: `slice/08-tabs`
Issue: #11
PR: #
Spec sections: §3 (shell model), §4 (where commands render, URL behaviour), §12 (tab bar); `reference/html/client.html`

## Goal

Commands for one service, client, project or article open in their own tab, so a visitor can keep several open beside the main terminal and move between them. The tab bar, `tab <n>`, `close` and the URL all agree.

## Acceptance criteria

1. [ ] Tab state: opening a path focuses its tab if one is open, otherwise adds a tab and focuses it. Closing the active tab focuses its left neighbour, tab 1 can't be closed, and `tab <n>` focuses an open tab or reports there is no such tab. (unit: `src/terminal/tabs.test.ts`)
2. [ ] Tab labels follow §3: the last path segment for clients, projects and articles (`acme`, `billing-rebuild`), and the path without its leading slash for services (`services/agile`). (unit: `src/terminal/tabs.test.ts`)
3. [ ] Running a tab command opens or focuses its tab, which shows the command's echo and its one screen, and pushes its URL. The main terminal keeps its scrollback. (component: `src/terminal/Terminal.test.tsx`)
4. [ ] A command that prints, run while another tab is active, switches to tab 1 and prints there. (component: `src/terminal/Terminal.test.tsx`)
5. [ ] Clicking a tab or typing `tab <n>` focuses it and replaces the URL with that tab's path. `tab <n>` for a tab that isn't open prints `tab <n>: no such tab.` (component: `src/terminal/Terminal.test.tsx`)
6. [ ] `close`, or a tab's `×` button (labelled "Close tab <n>"), closes that tab, focuses its left neighbour and replaces the URL. `close` on tab 1 does nothing. (component: `src/terminal/Terminal.test.tsx`)
7. [ ] A fresh load of a tab URL shows tab 1 with the home output and the tab open and focused. Browser back and forward to a tab URL open or focus its tab; to any other URL, they focus tab 1 and print there. (component: `src/terminal/Terminal.test.tsx`)
8. [ ] The tab bar is a `<nav>` labelled "Open tabs", with the active tab marked `aria-current="page"`. It scrolls horizontally when the tabs overflow. (component: `src/terminal/Terminal.test.tsx`; e2e: `e2e/tabs.spec.ts`)
9. [ ] In a real browser, tabs open, switch and close with the URL following, and the axe scan of a tab URL is clean. (e2e: `e2e/tabs.spec.ts`, `e2e/accessibility.spec.ts`)

## Out of scope

- The screens inside tabs (slice 10). Until then a tab shows its echo and "not available yet".
- Tappable commands (11), and the phone's tab counter and tab list (13).

## Design notes

- The spec gives no label rule for articles. They use their slug, like clients and projects, because article slugs are already descriptive.

## How to verify locally

```
npm ci
npm run verify
npm run dev   # type: clients <a client slug>, then about, then tab 2, then close
```

## Deferred / follow-ups
