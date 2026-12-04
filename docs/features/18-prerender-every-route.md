# Slice 18: Prerender check for every route

Status: done
Branch: `slice/18-prerender-every-route`
Issue: #51
PR: #58
Spec sections: §2, §4 (every route has a URL), §14 (prerendered content); `docs/reviews/2026-12-04.md` P2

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
- **Hydration.** Checked for one route of each kind: 10 today, since there are no articles yet, so article hydration is checked once one exists. The old sample had 7 fixed paths. Hydration is per screen type, and loading all 41 with JavaScript would slow the suite for no extra cover. Afterwards a command that leads elsewhere must change the URL, so the check proves the prompt still works.
- **No production change.** Nothing failed: every route already prerenders. To prove the tests would catch a fault, I deleted one project's built page and emptied a client's prerendered markup in `dist/`. The file check and the no-JavaScript check each failed, then passed after a rebuild.
- **The fixed sample is gone,** along with its hand-written expectations (such as "twenty years" for cv) that would break when the copy changes. The 404 checks use the content too.
- **One test per route** with JavaScript off, so a broken page doesn't hide the others, and the suite has no single long test that a slow deployed host could time out.
- **Expected text** is taken as a visitor reads it, through a real HTML parser (jsdom, already a dev dependency, with its types added): block tags separate words, inline tags don't, and every entity decodes (after Copilot's review; a hand-written decoder missed `&ndash;`). Titles and the 404 page's content are parsed too, rather than compared with escaped HTML. Clients, projects, services and articles are checked for their body text as well as their title.
- **Deployed runs.** The build-output check reads `dist/`, so it is skipped when `E2E_BASE_URL` points the tests at a deployed site.
- **Self-review.** `/code-review` found these, all fixed:
  - the closing command check passing without the prompt working;
  - every route in one test;
  - crude text extraction;
  - titles-only checks for clients and projects;
  - the `dist/` check against deployed sites;
  - leftover hand-written expectations;
  - the kind count.

## How to verify locally

```
npm ci
npm run build
npx playwright test e2e/prerender.spec.ts
```

## Deferred / follow-ups
