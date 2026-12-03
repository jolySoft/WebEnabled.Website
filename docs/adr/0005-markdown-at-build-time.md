# ADR 0005: Markdown is rendered to HTML at build time

Status: accepted
Date: 2026-12-03

## Context

Content bodies are Markdown (SPEC §11): about, the CV summary, service and client bodies, project sections and articles. The screens show them as formatted text, with headings carrying an accent `#` or `##` prefix (§9). Slice 04 kept bodies as Markdown text.

Options considered:

- **Render in the browser with `react-markdown`.** Safe by construction (React elements, no raw HTML), but it ships a Markdown parser and its plugins to every visitor, and the work is repeated on every render.
- **Render at build time.** The content plugin already reads every file in Node. Rendering there adds nothing to the browser bundle, and prerendering (slice 14) gets the same HTML for free.

## Decision

- The content loader renders each body to HTML with `marked` at build time, next to the Markdown text. The app inserts that HTML with `dangerouslySetInnerHTML` inside a `.prose` container.
- Heading prefixes are CSS (`h1::before { content: '# ' }`), so the Markdown stays plain.
- The content is the owner's own, committed to this repository and reviewed in pull requests, so the HTML is trusted and not sanitised. If content ever comes from anyone else, sanitise it in the loader first.

## Consequences

- No Markdown parser in the browser bundle.
- Raw HTML in a content file reaches the page as written. That is acceptable for owner-written content, and recorded here so it is revisited if that changes.
- `marked` is a build-time dependency of the loader only.
