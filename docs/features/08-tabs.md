# Slice 08: Tabs

Status: done
Branch: `slice/08-tabs`
Issue: #11
PR: #38
Spec sections: §3 (shell model), §4 (where commands render, URL behaviour), §12 (tab bar); `reference/html/client.html`

## Goal

Commands for one service, client, project or article open in their own tab, so a visitor can keep several open beside the main terminal and move between them. The tab bar, `tab <n>`, `close` and the URL all agree.

## Acceptance criteria

1. [x] Tab state: opening a path focuses its tab if one is open, otherwise adds a tab and focuses it. Closing the active tab focuses its left neighbour, tab 1 can't be closed, and `tab <n>` focuses an open tab or reports there is no such tab. (unit: `src/terminal/tabs.test.ts`)
2. [x] Tab labels follow §3: the last path segment for clients, projects and articles (`acme`, `billing-rebuild`), and the path without its leading slash for services (`services/agile`). (unit: `src/terminal/tabs.test.ts`)
3. [x] Running a tab command opens or focuses its tab, which shows the command's echo and its one screen, and pushes its URL. The main terminal keeps its scrollback. (component: `src/terminal/Terminal.test.tsx`)
4. [x] A command that prints, run while another tab is active, switches to tab 1 and prints there. (component: `src/terminal/Terminal.test.tsx`)
5. [x] Clicking a tab or typing `tab <n>` focuses it and replaces the URL with that tab's path. `tab <n>` for a tab that isn't open prints `tab <n>: no such tab.` (component: `src/terminal/Terminal.test.tsx`)
6. [x] `close`, or a tab's `×` button (labelled "Close tab <n>"), closes that tab, focuses its left neighbour and replaces the URL. `close` on tab 1 does nothing. (component: `src/terminal/Terminal.test.tsx`)
7. [x] A fresh load of a tab URL shows tab 1 with the home output and the tab open and focused. Browser back and forward to a tab URL open or focus its tab; to any other URL, they focus tab 1 and print there. (component: `src/terminal/Terminal.test.tsx`)
8. [x] The tab bar is a `<nav>` labelled "Open tabs", with the active tab marked `aria-current="page"`. It scrolls horizontally when the tabs overflow. (component: `src/terminal/Terminal.test.tsx`; e2e: `e2e/tabs.spec.ts`)
9. [x] In a real browser, tabs open, switch and close with the URL following, and the axe scan of a tab URL is clean. (e2e: `e2e/tabs.spec.ts`, `e2e/accessibility.spec.ts`)

## Out of scope

- The screens inside tabs (slice 10). Until then a tab shows its echo and "not available yet".
- Tappable commands (11), and the phone's tab counter and tab list (13).

## Design notes

- **Article labels.** The spec gives no label rule for articles. They use their slug, like clients and projects, because article slugs are already descriptive.
- **`src/terminal/shell.ts`** is pure. It owns the main session and the tabs, and decides where every command lands: `startShell` for a fresh load, `runCommand` for typed input, `land` for browser back and forward, and `focusTabNumber` and `closeTabNumber` for the tab bar. Each returns the URL change to make: push for a command, replace for switching tabs, or back. `Terminal.tsx` only applies the step.
- **`src/terminal/tabs.ts`** is the tab list. Tabs are identified by path (and keyed by it in the tab bar), numbered as on screen, and tab 1 is the main terminal. `closeTab` closes any tab; closing the active one focuses its left neighbour.
- **History.** Switching tabs replaces the URL, so two neighbouring entries can end up with the same path. `useUrl` tracks the depth it stands at, so moving between the site's own entries counts as a move even when the path is the same, while a `#hash` entry at the same path still doesn't.
- **`back`** typed on another tab doesn't echo: the echo would land in the hidden main terminal. On tab 1 it echoes as before.
- **Accessibility.** A tab's screen is a polite live region, so it is announced like main-terminal output. Closing a tab with its button moves focus to the prompt. The scroll container is focusable, so the keyboard can scroll it when nothing inside takes focus (axe `scrollable-region-focusable`). jsx-a11y's `no-noninteractive-tabindex` is disabled on that one line, with the reason. `[hidden]` now always wins over a class's `display`, because the hidden main scrollback was still rendering behind tabs; only the browser test could see that.
- **Scrolling.** Focusing tab 1 again brings its latest output back into view.
- **Announcements (from Copilot's review).** A tab's live region is always mounted, so a new tab's screen is announced when it is inserted. Output printed from another tab, where the main log was hidden until that render, is also said through a visually hidden `role="status"` region. That text is built by `accessibleText`, which reads the banner by its label, not its block characters.
- **System messages.** `tab <n>: no such tab.` stays in code, like the other system messages.
- **Self-review.** `/code-review` found four real issues:
  - Back did nothing after a tab switch left two entries with the same URL.
  - Tabs were keyed by label, which can collide.
  - A tab's screen wasn't announced.
  - Returning to tab 1 could show old output.

  It also found two nits: focus was lost after closing a tab, and `back` echoed into the hidden terminal. All six were fixed test-first. `/simplify` applied the pure `shell.ts`, dropped `closeActive`, and added `activeTab`, one `settle` in `useUrl`, and path keys. Skipped: trimming `e2e/tabs.spec.ts` to browser-only checks, because it is the test that caught the hidden-scrollback bug.

## How to verify locally

```
npm ci
npm run verify
npm run dev   # type: clients <a client slug>, then about, then tab 2, then close
```

## Deferred / follow-ups

- The phone layout's tab counter and full-screen tab list (slice 13).
