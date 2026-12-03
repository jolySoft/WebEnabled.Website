# Slice 03: Design tokens, fonts and base styles

Status: in progress
Branch: `slice/03-design-tokens`
Issue: #6
PR: #
Spec sections: §2 (self-hosted fonts), §9 (visual design), §10 (logo font), §12 (focus); `design_assets/tokens/`

## Goal

Every page is set in JetBrains Mono NL, 15 px on a 24 px line, light grey on the slate ground, with the accent focus ring on anything focused from the keyboard. The tokens and fonts come straight from `design_assets/`, and the fonts come from the site's own origin, never a CDN.

## Acceptance criteria

1. [ ] The design tokens from `design_assets/tokens/tokens.css` are available on the root element (for example `--color-accent` is `#f05a30`). (e2e: `e2e/styles.spec.ts`)
2. [ ] The page has the ground colour `#16181b` as its background, `#e6e8ea` text, no body margin, and JetBrains Mono NL at 15 px on a 24 px line. (e2e: `e2e/styles.spec.ts`)
3. [ ] A button focused from the keyboard shows a 2 px solid accent outline with a 2 px offset. (e2e: `e2e/styles.spec.ts`)
4. [ ] JetBrains Mono NL regular and bold both load, and every font request goes to the site's own origin. (e2e: `e2e/styles.spec.ts`)
5. [ ] The served font files are byte-for-byte the files in `design_assets/fonts/`, so the block-element range U+2580 to U+259F is not subset out. (e2e: `e2e/styles.spec.ts`)
6. [ ] The page makes no requests to any other origin. (e2e: `e2e/styles.spec.ts`)
7. [ ] The axe scan of `/` still reports no serious or critical violations, now including colour contrast with the real palette. (e2e: `e2e/accessibility.spec.ts`)

## Out of scope

- Headings with `#` prefixes, the banner, the tab bar, the prompt and every layout token (slice 06 onward).
- The phone breakpoint and its sizes (slice 13).
- The OFL licence notice in the site's output; the licence file stays in `design_assets/fonts/`.

## Design notes

## How to verify locally

```
npm ci
npm run verify
npm run dev   # the page is now monospace, light grey on slate; Tab to a control to see the focus ring
```

## Deferred / follow-ups
