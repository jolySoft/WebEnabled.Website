# Slice 21: New home banner (design pack v2)

Status: in progress
Branch: `slice/21-new-banner`
Issue: #55
PR: #
Spec sections: §2, §8, §10; `design_assets/CHANGELOG.md` (4 December 2026), `design_assets/logo/README.md`, `reference/html/home.html`

## Goal

The home screen shows the new banner: line art in plain keyboard characters, 69 columns by 5 rows, bold, in the accent colour, replacing the 80 × 8 block-character banner.

## Acceptance criteria

1. [ ] The design pack from `design/v2-design-asset` is in `main`: banner text and SVG, logo README, SPEC, tokens, home reference and CHANGELOG. (the pack's own commit, cherry-picked with its author)
2. [ ] Home prints the new `logo/banner.txt` exactly, every space kept, as one `role="img"` element named "Web3nabled"; screen readers hear only the name. (component: `src/terminal/Terminal.test.tsx`)
3. [ ] In a real browser the banner is bold, accent, 15 px on 19 px, five rows, about 621 × 95 px, as in the reference. The phone still omits it. (e2e: `e2e/terminal.spec.ts`, `e2e/phone.spec.ts`)
4. [ ] The whole-pixel-cell rule, the block-character comments and the tests that assumed them are gone. (review)

## Out of scope

- A favicon or share image: none exists yet, so there is nothing to regenerate from `banner.svg`.
- Any other home screen change.

## Design notes

## How to verify locally

```
npm ci
npm run verify
npm run dev   # the home screen at desktop width
```

## Deferred / follow-ups
