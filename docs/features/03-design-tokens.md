# Slice 03: Design tokens, fonts and base styles

Status: in review
Branch: `slice/03-design-tokens`
Issue: #6
PR: #31
Spec sections: §2 (self-hosted fonts), §9 (visual design), §10 (logo font), §12 (focus); `design_assets/tokens/`

## Goal

Every page is set in JetBrains Mono NL, 15 px on a 24 px line, light grey on the slate ground, with the accent focus ring on anything focused from the keyboard. The tokens and fonts come straight from `design_assets/`, and the fonts come from the site's own origin, never a CDN.

## Acceptance criteria

1. [x] The design tokens from `design_assets/tokens/tokens.css` are available on the root element (for example `--color-accent` is `#f05a30`). (e2e: `e2e/styles.spec.ts`)
2. [x] The page has the ground colour `#16181b` as its background, `#e6e8ea` text, no body margin, and JetBrains Mono NL at 15 px on a 24 px line. (e2e: `e2e/styles.spec.ts`)
3. [x] Headings sit on the body line (15 px on 24 px) except `h1`, which uses the title size, 24 px on 32 px, as in the reference screens. (e2e: `e2e/styles.spec.ts`; added during self-review, see design notes)
4. [x] A button focused from the keyboard shows a 2 px solid accent outline with a 2 px offset. (e2e: `e2e/styles.spec.ts`)
5. [x] JetBrains Mono NL regular and bold both load, and every font request goes to the site's own origin. (e2e: `e2e/styles.spec.ts`)
6. [x] The served font files are byte-for-byte the files in `design_assets/fonts/`, so the block-element range U+2580 to U+259F is not subset out. (e2e: `e2e/styles.spec.ts`)
7. [x] The page makes no requests to any other origin. (e2e: `e2e/styles.spec.ts`)
8. [x] The axe scan of `/` still reports no serious or critical violations, now including colour contrast with the real palette. (e2e: `e2e/accessibility.spec.ts`)

## Out of scope

- Headings with `#` prefixes, the banner, the tab bar, the prompt and every layout token (slice 06 onward).
- The phone breakpoint and its sizes (slice 13).
- The OFL licence notice in the site's output; the licence file stays in `design_assets/fonts/`.

## Design notes

- `src/styles/global.css` imports `design_assets/tokens/tokens.css` directly rather than copying it. Vite resolves the `../fonts/*.woff2` URLs in that file, copies the original font files into `dist/assets/` with hashed names, and rewrites the URLs. So the hand-off stays the single source of the tokens and fonts, nothing is subset, and nothing loads from a CDN.
- The background is set on `html`, not only `body`, so the ground colour also fills the canvas beyond a short page and during overscroll.
- The focus ring uses `:focus-visible` on every element, as the reference pages do for buttons and inputs, so links get it too and mouse clicks don't show it.
- The page has no controls yet, so the focus test adds a button, tabs to it and checks the computed outline.
- Test order: criteria 1, 2 and 4 went red first, failing on an empty token, a transparent background and Chrome's default `auto` outline. The global stylesheet made them green and also delivered the self-hosted fonts, so the font checks (criteria 5 to 7) passed when written. They were proved able to fail with temporary probes, reverted before committing: a CDN `@import` failed the other-origin check, and pointing the regular face at an altered copy of the font failed the load and byte-identity checks. The three font checks share one page load and use soft assertions, so each failure is reported; a face that fails to load is skipped rather than throwing, so the byte check still runs.
- Criterion 3 came from `/code-review`: the browser's default `h1` is 30 px and inherited the 24 px body line, so it would overlap itself when wrapping. It went red, then one rule made every heading inherit the body size and line, with `h1` the only exception, matching the reference screens.
- CI's deploy check (gate 10) now runs `e2e/styles.spec.ts` as well as the smoke test, so the deployed site is checked for self-hosted, unmodified fonts and no third-party requests.
- Self-review. `/code-review` raised six nits, all fixed: heading sizes (above), a cwd-dependent path in the byte test, the styles checks not run against the deployed site, `global.css` imported after `App`, DOM types leaking into the Node config files, and a brittle exact font-request count. `/simplify` applied: one page load for the font checks, hashing the bytes the page received rather than downloading again, a shared `open()` helper in `e2e/helpers.ts`, and one general heading rule. Skipped: trimming the deploy run to the origin check only (the byte check is worth running against Cloudflare and costs a few page loads), font preloading (below), and margin resets (layout, set by the screen slices against the references).
- `e2e/` moves to its own `tsconfig.e2e.json` with the `DOM` lib, because callbacks passed to `page.evaluate` run in the browser and use `document`. `tsconfig.node.json` keeps the config files Node-only.

## How to verify locally

```
npm ci
npm run verify
npm run dev   # the page is now monospace, light grey on slate (no controls yet; the focus ring shows from slice 06)
```

## Deferred / follow-ups

- Preload the regular font so it doesn't swap in after the first paint. The hashed filename needs build support; slice 14 (prerendering) is the natural place.
- The phone title size (`--font-size-title-phone`, 20 px on 28 px) arrives with the phone layout in slice 13.
