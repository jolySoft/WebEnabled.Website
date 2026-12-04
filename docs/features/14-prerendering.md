# Slice 14: Prerendering and 404

Status: in progress
Branch: `slice/14-prerendering`
Issue: #17
PR: #
Spec sections: §2 (prerendering), §4 (URL behaviour, 404); ADR 0006

## Goal

Every URL returns its real content as HTML, readable with JavaScript off and by search engines. Deep links work on a plain static host, and an unknown path gets a 404 page.

## Acceptance criteria

1. [ ] `prerenderPage` puts a route's rendered markup, path and title into the page template, and names each output file (`/` is `index.html`, `/about` is `about.html`, `/clients/acme/x` is `clients/acme/x.html`). (unit: `src/prerender.test.ts`)
2. [ ] The app renders without a browser: the terminal's starting path comes from a prop, not `window`. (unit: `src/render.test.tsx`)
3. [ ] `npm run build` writes one HTML file per route the content defines, each with its content and title, plus `404.html` showing the home screen. (e2e: `e2e/prerender.spec.ts`)
4. [ ] With JavaScript disabled, each route's page shows its content: home, about, contact, cv, a service, a client and a project. (e2e: `e2e/prerender.spec.ts`)
5. [ ] With JavaScript on, a prerendered page hydrates without errors and works. A path that wasn't prerendered (the 404 page) is cleared and rendered fresh for the actual path. (e2e: `e2e/prerender.spec.ts`)
6. [ ] The deployed site serves `404.html` with a 404 status for an unknown path. (CI: the deploy job's smoke check; manual: Cloudflare behaviour)

## Out of scope

- The list screens and `help` (slices 09b and 06b) are prerendered when they exist.
- Sitemaps and social share images (open questions in SPEC §13).

## Design notes

- ADR 0006: a small `renderToString` script, not an SSG plugin.

## How to verify locally

```
npm ci
npm run verify
npm run build && ls dist   # one .html file per route, and 404.html
```

## Deferred / follow-ups
