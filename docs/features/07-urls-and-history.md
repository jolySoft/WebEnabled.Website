# Slice 07: URLs and history

Status: in review
Branch: `slice/07-urls-and-history`
Issue: #10
PR: #37
Spec sections: §4 (URL behaviour); ADR 0004

## Goal

Every screen has a URL that can be shared and bookmarked. Running a command moves the URL, browser back and forward and the `back` command agree, and loading a URL directly behaves as if its command had just been typed. The tab shows a title for each screen.

## Acceptance criteria

1. [x] The document title follows the path: `Web3nabled` for `/`, `about · Web3nabled`, `acme · clients · Web3nabled`, and `Web3nabled` for a path that isn't a screen. (unit: `src/commands/routes.test.ts`)
2. [x] A fresh session started at a path behaves as if its command had been typed: `/` shows `home`, `/about` shows `> about` and its output, and an unknown path such as `/nope` shows the unknown-command message for `nope`. (unit: `src/terminal/session.test.ts`)
3. [x] Running a command that has a URL pushes that URL, unless it is already the current one. Unknown commands, `clear` and other built-ins leave the URL alone. (component: `src/terminal/Terminal.test.tsx`)
4. [x] Browser back and forward run the command for the new URL, without pushing another entry. (component: `src/terminal/Terminal.test.tsx`; e2e: `e2e/history.spec.ts`)
5. [x] `back` is echoed and goes back one history entry. On the first page of a visit it prints `back: nothing to go back to.` and stays on the site. (component: `src/terminal/Terminal.test.tsx`; e2e: `e2e/history.spec.ts`)
6. [x] The document title updates as the URL changes. (component: `src/terminal/Terminal.test.tsx`; e2e: `e2e/history.spec.ts`)
7. [x] A deep link such as `/about` loads the site directly in the built app. (e2e: `e2e/history.spec.ts`)
8. [x] CI's Playwright install retries instead of failing on one slow apt mirror. (CI: `.github/workflows/ci.yml`; manual: file review)

## Out of scope

- Opening tabs for tab URLs, and replacing the URL when switching tabs (slice 08). Until then, a tab URL such as `/clients/acme` runs its command in the main terminal, like any other.
- The 404 status for unknown paths (slice 14, with `404.html`).
- The screens themselves (09, 10): most commands still print "not available yet".

## Design notes

- **ADR 0004:** the History API, not React Router. The parser is the only route table.
- **`useUrl`** (`src/terminal/history.ts`) owns the URL. It rewrites a deep link to the screen's own spelling (`/About/` becomes `/about`), sets the title, pushes on `navigate`, and calls back when browser back or forward lands on a different path. A move that only changes the `#hash` runs nothing.
- **History depth.** Each entry the site pushes records its depth in the visit, so `back` on the first page prints `back: nothing to go back to.` instead of leaving the site. Entries the site didn't push (a `#hash` link) inherit the last depth seen.
- **`back`** is echoed, then `history.back()`. The `popstate` that follows runs the command for the page it lands on, so the scrollback reads `> back` then `> home`.
- **Fresh sessions** start from `forPath(path)`. Built-ins have no URL, so `/clear` or `/back` show the unknown-command message rather than running.
- **Copy.** "back: nothing to go back to." is a system message, like slice 06's unknown-command text, so it stays in code.
- **Deep links** work because `vite preview` and Cloudflare Pages (with no `404.html` yet) serve `index.html` for unknown paths. Slice 14's prerendering and `404.html` will keep that working per route.
- **CI.** `scripts/install-playwright.sh` installs Chromium with three tries of 150 s, clearing a stuck apt between them. It is used by both jobs, after the 5-minute timeout from slice 05 tripped on slice 06's preview deploy.
- **Tests.** Unit and component tests went red first. `e2e/history.spec.ts` was written after the component tests drove the behaviour, to check it against a real browser history. The axe scan now also covers `/about` and the unknown path `/nope`.
- **Self-review.** `/code-review` found three real bugs, all fixed test-first: an un-normalised deep link pushed a duplicate entry, a `#hash`-only move re-ran the command, and `back` was refused after a `#hash` entry. It also found two nits, both fixed: a stray space for `/nope/`, and the CI retry not clearing apt's lock. `/simplify` applied: the `useUrl` hook, `back` decided once, `forPath` parsing once, no test-only production API, a shared CI script and a shared e2e `type` helper.

## How to verify locally

```
npm ci
npm run verify
npm run dev   # type about, then use the browser's back button; open /about directly
```

## Deferred / follow-ups

- `/help` as a URL shows "Unknown command: help". Slice 06b decides whether `/help` should print help.
- Slice 08: switching tabs replaces the URL (`useUrl` will need a replace option), and tab URLs open tabs on a fresh load.
