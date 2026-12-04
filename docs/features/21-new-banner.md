# Slice 21: New home banner (design pack v2)

Status: in review
Branch: `slice/21-new-banner`
Issue: #55
PR: #56
Spec sections: §2, §8, §10; `design_assets/CHANGELOG.md` (4 December 2026), `design_assets/logo/README.md`, `reference/html/home.html`

## Goal

The home screen shows the new banner: line art in plain keyboard characters, 69 columns by 5 rows, bold, in the accent colour, replacing the 80 × 8 block-character banner.

## Acceptance criteria

1. [x] The design pack from `design/v2-design-asset` is in `main`: banner text and SVG, logo README, SPEC, tokens, home reference and CHANGELOG. (the pack's own commit, cherry-picked with its author)
2. [x] Home prints the new `logo/banner.txt` exactly, every space kept, as one `role="img"` element named "Web3nabled"; screen readers hear only the name. (component: `src/terminal/Terminal.test.tsx`)
3. [x] In a real browser the banner is bold, accent, 15 px on 19 px, five rows, about 621 × 95 px, as in the reference. The phone still omits it. (e2e: `e2e/terminal.spec.ts`, `e2e/phone.spec.ts`)
4. [x] The whole-pixel-cell rule, the block-character comments and the tests that assumed them are gone. (review)

## Out of scope

- A favicon or share image: none exists yet, so there is nothing to regenerate from `banner.svg`.
- Any other home screen change.

## Design notes

- **The pack is brought in as it was made.** Commit 45962db from `design/v2-design-asset` is cherry-picked with its author, so the hand-off stays a separate, reviewable change from the code that uses it.
- **Almost nothing changes in code.** The banner was already loaded raw (`banner.txt?raw`) and rendered as one `role="img"` element with `white-space: pre`, so the new art, with its backslashes, backticks and leading spaces, works as it is. The only code change is `font-weight: var(--banner-font-weight)` (700, the new token) and dropping the whole-pixel-cell comment.
- **Tests.** The component test now pins the exact file text and row lengths (60, 61, 62, 68, 69), so a formatter or trim that touched the art would fail. The browser test checks bold, 15 px on 19 px, accent and 621 × 95 px. It went red on the missing bold before the CSS change. The font check's comment no longer mentions block characters; the check itself (fonts served byte-identical) stays.
- **Self-review.** `/code-review` found only nits, all fixed except one:
  - the README banner width (720 to 621);
  - a `.gitattributes` rule keeping `design_assets/logo/*.txt` LF, since the art depends on every byte;
  - the announcement test now checks that no row of the art is read out;
  - a stale U+2580 note and the section order in the build plan.

  Kept: the design pack commit's own message, as the owner wrote it; the squash title is conventional. The code change is one CSS property, so the cleanup pass was done by hand rather than with `/simplify`'s reviewers.
- **Checked against the reference.** A 1440 px screenshot matches `reference/png/home.png`. The one other difference there, the "Type a command, or tap one." line, is the existing home-hint follow-up.

## How to verify locally

```
npm ci
npm run verify
npm run dev   # the home screen at desktop width
```

## Deferred / follow-ups

- The home hint lines ("Type a command, or tap one." and the key hint), shown in the reference: an existing follow-up from slices 11 and 12.
- Favicon and share image from `banner.svg` when they are made (SPEC §13).
