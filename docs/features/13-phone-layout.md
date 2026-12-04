# Slice 13: Phone layout

Status: in progress
Branch: `slice/13-phone-layout`
Issue: #16
PR: #
Spec sections: §8 (responsive rules), §10 (wordmark), §12; `reference/html/home-phone.html`, `tabs-phone.html`, `client-phone.html`

## Goal

At 860 px and below, the site works as a phone app: a slim top bar with the wordmark and a tab counter, a full-screen list of open tabs, no banner, tighter padding, large tap targets and two-line project rows.

## Acceptance criteria

1. [ ] Phone top bar: on tab 1 it shows the wordmark and a `[n]` counter labelled "Tabs, n open". On another tab it shows the counter (labelled "…, showing tab k"), the tab's path, and a "Close tab" control. (component: `src/terminal/Terminal.test.tsx`)
2. [ ] The counter opens the tab list, a full-screen list of every open tab with the current one marked. Choosing a tab focuses it and closes the list. Each tab except tab 1 has a close control, and "Close the tab list" closes it. (component: `src/terminal/Terminal.test.tsx`)
3. [ ] At 860 px and below, the desktop tab bar and the banner are hidden, and the top bar shows. Above 860 px it is the other way round. (e2e: `e2e/phone.spec.ts`)
4. [ ] At 860 px and below: 16 px side padding, every tappable row at least 44 px tall, 20 px titles on 28 px, and project rows on two lines with the details and year under the title. (e2e: `e2e/phone.spec.ts`)
5. [ ] The current tab in the tab list is in inverse video (accent background, ground text). (e2e: `e2e/phone.spec.ts`)
6. [ ] The e2e matrix adds a 390 × 844 touch phone, and the axe scan passes there. (config: `playwright.config.ts`; e2e: `e2e/phone.spec.ts`, `e2e/accessibility.spec.ts`)

## Out of scope

- WebKit in the e2e matrix: a follow-up, because it needs system libraries the developer machine lacks without `sudo` and CI would install them from the unreliable apt mirror.
- Prerendering (slice 14).

## Design notes

## How to verify locally

```
npm ci
npm run verify
npm run dev   # narrow the window below 860 px, or use the browser's phone view
```

## Deferred / follow-ups
