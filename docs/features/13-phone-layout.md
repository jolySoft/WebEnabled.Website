# Slice 13: Phone layout

Status: in review
Branch: `slice/13-phone-layout`
Issue: #16
PR: #45
Spec sections: §8 (responsive rules), §10 (wordmark), §12; `reference/html/home-phone.html`, `tabs-phone.html`, `client-phone.html`

## Goal

At 860 px and below, the site works as a phone app: a slim top bar with the wordmark and a tab counter, a full-screen list of open tabs, no banner, tighter padding, large tap targets and two-line project rows.

## Acceptance criteria

1. [x] Phone top bar: on tab 1 it shows the wordmark and a `[n]` counter labelled "Tabs, n open". On another tab it shows the counter (labelled "…, showing tab k"), the tab's path, and a "Close tab" control. (component: `src/terminal/Terminal.test.tsx`)
2. [x] The counter opens the tab list, a full-screen dialog named "Tab list" listing every open tab, with the current one marked. Choosing a tab focuses it and closes the list. Each tab except tab 1 has a close control, and "Close the tab list" or Escape closes it. While the list is open, the page behind it is inert, and focus returns to the counter when it closes. (component: `src/terminal/Terminal.test.tsx`)
3. [x] At 860 px and below, the desktop tab bar and the banner are hidden, and the top bar shows. Above 860 px it is the other way round. (e2e: `e2e/phone.spec.ts`)
4. [x] At 860 px and below: 16 px side padding, every tappable row at least 44 px tall, 20 px titles on 28 px, project rows on two lines with the details and year under the title, a 10ch command column, a muted `[n]` counter, and no client logo slot. (e2e: `e2e/phone.spec.ts`)
5. [x] The current tab in the tab list is in inverse video (accent background, ground text). (e2e: `e2e/phone.spec.ts`)
6. [x] The e2e matrix adds a 390 × 844 touch phone, and the axe scan passes there. (config: `playwright.config.ts`; e2e: `e2e/phone.spec.ts`, `e2e/accessibility.spec.ts`)

## Out of scope

- WebKit in the e2e matrix: a follow-up, because it needs system libraries the developer machine lacks without `sudo` and CI would install them from the unreliable apt mirror.
- Prerendering (slice 14).

## Design notes

- **Both bars, CSS picks one.** The desktop tab bar (`TabBar`) and the phone top bar (`TopBar` in `src/terminal/PhoneBar.tsx`) are both rendered, and the single 860 px media query hides one. That needs no JavaScript for layout, so prerendering (slice 14) shows the right bar at any width. The hidden bar is `display: none`, so it is also out of the accessibility tree. Both are `<nav aria-label="Open tabs">`, and only one is ever shown.
- **The tab list** is a `role="dialog"` with `aria-modal`, named "Tab list". While it is open, the bars and `main` are `inert`, so focus can't reach the page behind it. That gives a real focus trap with no extra focus code; past the last control, focus passes through the browser's own interface and comes back. On opening it focuses the current tab. Escape or the close control dismisses it, and focus returns to the counter. Closing a tab inside it keeps focus on the current tab. Its rows show each tab's path (`clients/acme`), as in `tabs-phone.html`.
- **Focus returns** go through one `focusNext` hook that runs after render, because a pressed button may be gone and the page is inert until the list closes.
- **Copy in code:** the wordmark spells the logo (`logo/README.md`), and "tabs", "home" and the control labels are interface chrome, like the other system text.
- **WebKit** is a follow-up: it needs `libevent-2.1-7t64`, `libavif16` and `libmanette-0.2-0`, which the developer machine lacks without `sudo`, and CI would install them from the unreliable apt mirror. The phone project emulates a 390 × 844 touch phone in Chromium (`isMobile`, `hasTouch`). It runs `phone.spec.ts` and `accessibility.spec.ts`, so axe is checked at phone width on every route.
- **Size.** About 370 lines of production code, roughly 200 of them CSS for the breakpoint, plus about 200 of tests. That's under the guideline, but close; it stays one slice because the top bar, tab list and phone CSS only make sense together.
- **Tests.** The component tests for the bar and list went red first. The phone browser tests were written after the CSS, apart from the counter, column, focus-trap and logo checks, which went red first.
- **Self-review.** `/code-review` found four real issues, all fixed test-first:
  - The list had no focus trap.
  - Focus was lost after choosing a tab.
  - Focus was lost after the phone close controls.
  - The client logo showed on the phone.

  It also found three nits: the shared "Open tabs" name (fixed, the dialog is now "Tab list"), the content rule (above) and the slice size (above). `/simplify` applied a shared `CloseButton`, merged CSS resets and inverse-video rules, a single breakpoint, and named `focusTab`/`closeTab`. Skipped: a native `<dialog>`, since `inert` gives the same trap with less change; and a shared tab-entry helper, which isn't worth it for two lists with different labels.

## How to verify locally

```
npm ci
npm run verify
npm run dev   # narrow the window below 860 px, or use the browser's phone view
```

## Deferred / follow-ups

- WebKit in the e2e matrix, once the libraries are available (locally, `sudo apt-get install libevent-2.1-7t64 libavif16 libmanette-0.2-0`) and CI can install them without the apt mirror.
