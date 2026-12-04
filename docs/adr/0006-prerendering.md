# ADR 0006: Prerender every route with a small renderToString script

Status: accepted
Date: 2026-12-04

## Context

SPEC §2 asks for every route to be prerendered to static HTML, so each URL returns real content without JavaScript, can be indexed and shared, and works as a deep link on a plain static host. Unknown paths should return a 404 status where the host allows. On Cloudflare Pages (ADR 0002), a `404.html` at the root is served, with a 404 status, for any path with no file.

The routes are not a static list. They come from the content (one per service, client, project and article) through the command parser (`allRoutes`). The app is one component tree that renders a different screen per path. It routes with the History API (ADR 0004), not a router library.

Options considered:

- **A Vite SSG plugin** (for example `vite-ssg` or `vite-plugin-ssr`). Most of these expect a router library or a file-system route table, neither of which this app has, and they bring their own conventions to the entry point.
- **A small script.** Vite's own SSR build bundles a server entry that renders the app for a path with React's `renderToString`. A short Node script then asks that entry for the path list and writes one HTML file per path.

## Decision

- `src/render.tsx` (`createRenderer`) renders any path with React's `renderToString` and lists the paths (from `allRoutes`). `src/entry-server.ts` applies it to the site's content and exports `paths` and `page(path)`; `vite build --ssr` bundles it with the same content plugin as the client build. The browser and the server render the same `Root` element, so hydration matches.
- `scripts/prerender.ts` runs after both builds. Into the client's `index.html` it writes each route's rendered markup and title, marking the root with the path it was rendered for (`data-path`). It writes `/about` as `about.html`, `/clients/acme` as `clients/acme.html` and so on, the names Cloudflare Pages serves without the extension. It also writes `404.html`, which shows the home screen: a visitor without JavaScript can go on from there, and with JavaScript the app clears it and shows the unknown-command message for the real path.
- `src/main.tsx` hydrates only when the page was prerendered for the current path. Otherwise, as on the 404 page or in the dev server, it renders fresh.
- Nothing the app renders depends on the browser at render time: the starting path is a prop, and every `window` or `document` use is in an effect or an event handler.

## Consequences

- No new dependencies, and the route list stays the parser's.
- The build gains two steps: the SSR build into `dist-server/` (not deployed) and the prerender script. `npm run build` runs all of them.
- `vite preview` serves the files the same way locally, so the end-to-end tests check the prerendered HTML with JavaScript off. The 404 status itself is Cloudflare's behaviour, checked against the deployed preview.
- Both layouts (desktop and phone) are in every page, with CSS choosing one, so prerendered pages work at any width.
- Cloudflare stops falling back to `index.html` once `404.html` exists. A path spelled differently from its file, such as `/About`, therefore gets a 404 status. With JavaScript, the app still shows about and rewrites the URL to `/about`; only clients without JavaScript, such as crawlers, see the 404. Cloudflare's `_redirects` can't match case-insensitively, so this is accepted; links the site itself writes are always canonical.
- The terminal marks itself `data-ready` once live, which the end-to-end tests wait for, since prerendered content is already on the page before hydration.
