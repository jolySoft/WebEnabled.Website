# Slice 18: Prerender check for every route

Status: in review
Branch: `slice/18-prerender-every-route`
Issue: #51
PR: #
Spec sections: §2, §4 (every route has a URL), §14 (prerendered content); `docs/code-review.md` P2

## Goal

Every route the content generates is proven to prerender correctly, not just a fixed sample. Adding a client or project can't silently produce a blank or wrongly titled deep link.

## Acceptance criteria

1. [x] The prerender browser tests derive their routes from the content (`allRoutes(knownSlugs(content))`), with each route's expected text taken from the content too. (e2e: `e2e/prerender.spec.ts`)
2. [x] For every route, its HTML file exists in `dist/` with its canonical `<title>`. (e2e: `e2e/prerender.spec.ts`)
3. [x] With JavaScript disabled, every route shows its screen's content. (e2e: `e2e/prerender.spec.ts`)
4. [x] One route of each kind hydrates without console errors and still runs a command. (e2e: `e2e/prerender.spec.ts`)

## Out of scope

Security headers and the custom domain (their own slices).

## Design notes

- **Routes and expectations from the content.** `allRoutes(knownSlugs(content))` gives the 41 routes. Each route's expected text comes from the content it renders: the home tagline, the first words of about and cv, the first contact link, the first service or client in the lists, the writing list's empty line (there are no articles yet), and each service's, client's and project's own text or name. A guard test fails if any route has nothing to look for.
- **What is checked for every route:**
  - its file in `dist/`, at `outputFile(path)`, with `<title>` equal to `titleFor(route)`;
  - its screen, shown with JavaScript disabled.
- **Hydration.** Checked for one route of each kind (11), where the old sample had 7 fixed paths: hydration is per screen type, and loading all 41 with JavaScript would slow the suite for no extra cover.
- **No production change.** Nothing failed: every route already prerenders. To prove the tests would catch a fault, I deleted one project's built page and emptied a client's prerendered markup in `dist/`. The file check and the no-JavaScript check each failed, then passed after a rebuild.
- **The fixed sample is gone,** along with its hand-written expectations (such as "twenty years" for cv) that would break when the copy changes.

## How to verify locally

```
npm ci
npm run build
npx playwright test e2e/prerender.spec.ts
```

## Deferred / follow-ups
