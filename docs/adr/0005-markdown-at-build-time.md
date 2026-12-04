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
- **Enforced at build time (slice 19, 4 December 2026):** a body containing raw HTML (block, inline or a comment) fails the build, as does a link or image, in a body or `contact.md`, that is not `https:`, `mailto:`, `tel:` or a path on this site. Rejecting raw HTML was chosen over sanitising it: owner content doesn't need it, a rule is simpler to explain than a sanitiser's allowlist, and nothing unexpected can reach the page.

## Consequences

- No Markdown parser in the browser bundle.
- Raw HTML in a content file fails the build, and links are limited to the schemes above, so a slip can't put a script, an event handler or a `javascript:` link on the page. Revisit this before content comes from anyone else, or a CMS is added.
- `marked` is a build-time dependency of the loader only.
