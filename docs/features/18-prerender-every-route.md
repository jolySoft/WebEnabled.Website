# Slice 18: Prerender check for every route

Status: in progress
Branch: `slice/18-prerender-every-route`
Issue: #51
PR: #
Spec sections: §2, §4 (every route has a URL), §14 (prerendered content); `docs/code-review.md` P2

## Goal

Every route the content generates is proven to prerender correctly, not just a fixed sample. Adding a client or project can't silently produce a blank or wrongly titled deep link.

## Acceptance criteria

1. [ ] The prerender browser tests derive their routes from the content (`allRoutes(knownSlugs(content))`), with each route's expected text taken from the content too. (e2e: `e2e/prerender.spec.ts`)
2. [ ] For every route, its HTML file exists in `dist/` with its canonical `<title>`. (e2e: `e2e/prerender.spec.ts`)
3. [ ] With JavaScript disabled, every route shows its screen's content. (e2e: `e2e/prerender.spec.ts`)
4. [ ] One route of each kind hydrates without console errors and still runs a command. (e2e: `e2e/prerender.spec.ts`)

## Out of scope

Security headers and the custom domain (their own slices).

## Design notes

## How to verify locally

```
npm ci
npm run build
npx playwright test e2e/prerender.spec.ts
```

## Deferred / follow-ups
