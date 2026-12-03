# ADR 0004: The URL layer uses the History API, not React Router

Status: accepted (supersedes the Routing row of ADR 0001)
Date: 2026-12-03

## Context

ADR 0001 chose React Router for the URL layer, following the spec's recommendation (SPEC §2). By slice 07 the shape of the site is clearer:

- Every screen is reached by a typed command. The command parser (`src/commands/`, slice 05) already maps commands, routes and URL paths in both directions, and checks slugs against the content.
- The URL behaviour (SPEC §4) is small: running a command pushes its path, back and forward re-run the command for the new path, a fresh load behaves as if the path's command had been typed, and the document title follows the path.
- Screens are not components chosen by a route table. They are outputs appended to a scrollback, or tabs (slice 08).

React Router's route matching, loaders and `<Link>` would sit unused beside the parser. The router would only provide `navigate` and the current location, which `history.pushState`, `history.back` and the `popstate` event already do.

## Decision

- Use the browser History API directly, in `src/terminal/`, with the parser as the only source of routes.
- Each history entry records its depth, so `back` on the first page doesn't leave the site.
- Revisit if a later slice needs nested layouts or data routing. Slice 14 prerenders each path by rendering the app for that path; it doesn't need a router to do that.

## Consequences

- One fewer dependency, and no second route table to keep in step with the parser.
- Slice 14's prerender ADR becomes 0005.
- The URL code is small and owned here, so it needs its own tests: unit and component tests for push, pop, `back` and titles, and browser tests for real back and forward and deep links.
