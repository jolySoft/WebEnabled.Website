# Slice 07: URLs and history

Status: in progress
Branch: `slice/07-urls-and-history`
Issue: #10
PR: #
Spec sections: §4 (URL behaviour); ADR 0004

## Goal

Every screen has a URL that can be shared and bookmarked. Running a command moves the URL, browser back and forward and the `back` command agree, and loading a URL directly behaves as if its command had just been typed. The tab shows a title for each screen.

## Acceptance criteria

1. [ ] The document title follows the path: `Web3nabled` for `/`, `about · Web3nabled`, `acme · clients · Web3nabled`, and `Web3nabled` for a path that isn't a screen. (unit: `src/commands/routes.test.ts`)
2. [ ] A fresh session started at a path behaves as if its command had been typed: `/` shows `home`, `/about` shows `> about` and its output, and an unknown path such as `/nope` shows the unknown-command message for `nope`. (unit: `src/terminal/session.test.ts`)
3. [ ] Running a command that has a URL pushes that URL, unless it is already the current one. Unknown commands, `clear` and other built-ins leave the URL alone. (component: `src/terminal/Terminal.test.tsx`)
4. [ ] Browser back and forward run the command for the new URL, without pushing another entry. (component: `src/terminal/Terminal.test.tsx`; e2e: `e2e/history.spec.ts`)
5. [ ] `back` is echoed and goes back one history entry. On the first page of a visit it prints `back: nothing to go back to.` and stays on the site. (component: `src/terminal/Terminal.test.tsx`; e2e: `e2e/history.spec.ts`)
6. [ ] The document title updates as the URL changes. (component: `src/terminal/Terminal.test.tsx`; e2e: `e2e/history.spec.ts`)
7. [ ] A deep link such as `/about` loads the site directly in the built app. (e2e: `e2e/history.spec.ts`)
8. [ ] CI's Playwright install retries instead of failing on one slow apt mirror. (CI: `.github/workflows/ci.yml`; manual: file review)

## Out of scope

- Opening tabs for tab URLs, and replacing the URL when switching tabs (slice 08). Until then, a tab URL such as `/clients/acme` runs its command in the main terminal, like any other.
- The 404 status for unknown paths (slice 14, with `404.html`).
- The screens themselves (09, 10): most commands still print "not available yet".

## Design notes

- ADR 0004: the History API, not React Router.

## How to verify locally

```
npm ci
npm run verify
npm run dev   # type about, then use the browser's back button; open /about directly
```

## Deferred / follow-ups
