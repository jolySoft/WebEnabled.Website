# Slice 14: Prerendering and 404

Status: in review
Branch: `slice/14-prerendering`
Issue: #17
PR: #46
Spec sections: §2 (prerendering), §4 (URL behaviour, 404); ADR 0006

## Goal

Every URL returns its real content as HTML, readable with JavaScript off and by search engines. Deep links work on a plain static host, and an unknown path gets a 404 page.

## Acceptance criteria

1. [x] `prerenderPage` puts a route's rendered markup, path and title into the page template, and names each output file (`/` is `index.html`, `/about` is `about.html`, `/clients/acme/x` is `clients/acme/x.html`). (unit: `src/prerender.test.ts`)
2. [x] The app renders without a browser: the terminal's starting path comes from a prop, not `window`. (unit: `src/render.test.tsx`)
3. [x] `npm run build` writes one HTML file per route the content defines, each with its content and title, plus `404.html` showing the home screen. (e2e: `e2e/prerender.spec.ts`)
4. [x] With JavaScript disabled, each route's page shows its content: home, about, contact, cv, a service, a client and a project. (e2e: `e2e/prerender.spec.ts`)
5. [x] With JavaScript on, a prerendered page hydrates without errors and works. A path that wasn't prerendered (the 404 page) is cleared and rendered fresh for the actual path. (e2e: `e2e/prerender.spec.ts`)
6. [x] The deployed site serves `404.html` with a 404 status for an unknown path. (CI: the deploy job's smoke check; manual: Cloudflare behaviour)

## Out of scope

- The list screens and `help` (slices 09b and 06b) are prerendered when they exist.
- Sitemaps and social share images (open questions in SPEC §13).

## Design notes

- **ADR 0006.** A small `renderToString` script, not an SSG plugin. `npm run build` runs the client build, Vite's SSR build of `src/entry-server.ts` into `dist-server/` (git-ignored, never deployed), then `node scripts/prerender.ts`. Node strips the TypeScript itself. It writes 42 pages today, one per route the content defines, as `about.html`, `clients/acme.html` and so on, the names Cloudflare Pages serves without the extension, plus `404.html`.
- **No browser at render time.** The starting path is a prop (`App`, `Terminal`, `useUrl`), and every `window` or `document` use is in an effect or a handler. A Node-environment unit test renders routes to prove it.
- **Hydration.** Each page's root carries the path it was rendered for. `main.tsx` hydrates when that matches the canonical current path; otherwise it clears the root and renders fresh. That happens for the 404 page (which shows home), and for the dev server's empty shell. Browser and server render the same `Root`, and a browser test checks every main page hydrates with no console errors.
- **Without JavaScript** (after Copilot's review), the site's commands are buttons that need it, so every prerendered page also carries a `<noscript>` list of ordinary links to every route, labelled with its command. Browsers show it only with JavaScript off, and it gives crawlers a path to every page.
- **404.** Cloudflare Pages serves `404.html` with a 404 status for any path without a file, and the deploy smoke check confirms it. Without JavaScript, a visitor sees the home screen and can go on; with it, the unknown-command message for the real path.
- **Mixed-case links** such as `/About` now get a 404 status, because Cloudflare stops falling back to `index.html` once `404.html` exists. With JavaScript the app still shows about and rewrites the URL to `/about`; only clients without JavaScript see the 404. This is recorded in ADR 0006.
- **Tests.** The `open()` helper now waits for the terminal's `data-ready` marker, because prerendered content is on the page before React hydrates.
- **Self-review.** `/code-review` found five real issues, all fixed test-first except the file-path fix:
  - e2e raced hydration.
  - The hydration test could miss errors.
  - `$` patterns in content were corrupted.
  - `URL.pathname` was used as a file path.
  - Mixed-case 404s (documented).

  It also found nits, all fixed: a misleading "Unknown command: 404." page, the flash of a non-hydrated page, wrong file names in the docs, and coverage of the entry point. `/simplify` applied one `Root` element. Skipped: moving the build into Vite's in-process build hook (the three-step chain is simple and visible), and deriving the script's `Server` type from `createRenderer` (that would pull the app's JSX types into the Node config).

## How to verify locally

```
npm ci
npm run verify
npm run build && ls dist   # one .html file per route, and 404.html
```

## Deferred / follow-ups

- The list screens (09b) and `help` (06b) are prerendered automatically once they exist, since the paths come from `allRoutes`.
