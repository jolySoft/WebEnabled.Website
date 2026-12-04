# Code review

**Reviewed revision:** `b64a35d` (`slice/09b-list-screens`), 2026-12-04  
**Review scope:** application routing and terminal, content loading/rendering, prerendering, CI/deployment, and the related unit and browser tests. Slice 09b is marked `in review`; this review describes the checkout, not necessarily the deployed production revision.  
**Method:** read-only code and test inspection. No application changes were made.

## Summary

The codebase has a clear separation between route/content logic and UI, strict content validation, a compact SSR/prerender pipeline, and unusually thorough interaction tests for the terminal, history, tabs, responsive layout, and accessibility. I found no confirmed production-breaking defect in the reviewed paths. The recommendations below focus on maintaining the documented content trust boundary and closing a test gap around the dynamically generated prerender route set.

## Prioritized recommendations

### P3 — Keep the Markdown and link trust boundary explicit

**Evidence:** `src/content/loadContent.ts:153-158` passes Markdown through `marked` without sanitization; `src/terminal/screens.tsx:6-8` inserts the resulting HTML through `dangerouslySetInnerHTML`. Contact links are loaded as any non-empty `href` at `src/content/loadContent.ts:327-333`. ADR 0005 explicitly accepts raw HTML because content is currently owner-authored and reviewed in pull requests, and says to sanitize if that trust model changes.

**Impact:** This is not evidence of an exposed untrusted-input vulnerability under the current owner-authored content model. If content is later accepted from less-trusted contributors or another source, raw HTML attributes such as event handlers could execute in visitors' browsers; unrestricted link schemes also make unsafe links easier to introduce accidentally.

**Recommendation:** Preserve the current model explicitly, or sanitize Markdown output in the content loader before it reaches React and validate contact-link protocols at build time. Define an allowlist that matches intended links (for example `https:`, `mailto:`, and `tel:`), and add loader tests for disallowed HTML/event-handler attributes and unsafe schemes. Revisit this before broadening content authorship or adding a CMS.

### P2 — Verify prerender output for every content-generated route

**Evidence:** Routes are generated from content in `src/commands/routes.ts:47-63` and `src/render.tsx:20-24`. The prerender browser suite's no-JavaScript matrix is a fixed sample in `e2e/prerender.spec.ts:16-25`; its build-output assertion checks the about title and one project file at `e2e/prerender.spec.ts:55-62`. Other E2E suites cover representative list and tab screens, but this does not assert no-JavaScript content, title, and hydration behavior for every generated route.

**Impact:** A regression affecting a less common service, client, project, or article can leave a generated deep link blank or incorrectly titled while the representative route tests still pass. The route set changes with content, so a manually maintained sample can silently become stale.

**Recommendation:** Derive expected paths from `allRoutes(knownSlugs(content))` in the prerender E2E suite. For every generated path, assert the corresponding output file exists and has its canonical title and rendered screen content; exercise the same paths with JavaScript disabled and verify hydration where practical. Keep route-family-specific visual/interaction assertions separate from this exhaustive build-output check.

## Strengths observed

- `src/commands/routes.ts` provides a central, typed mapping between commands, routes, paths, and content slugs; route conversion and edge cases have focused unit tests.
- `src/content/loadContent.ts` accumulates file-specific validation errors, validates slugs, dates, and service references, and has substantial fixture-based tests.
- The browser and server render the same root tree, and `e2e/prerender.spec.ts` verifies JavaScript-disabled rendering, representative hydration, and unknown-path behavior.
- `docs/CI.md` and `.github/workflows/ci.yml` document and implement distinct quality gates; the deploy job keeps Playwright execution after steps that use Cloudflare and PR-write tokens.
- Desktop and phone E2E coverage includes keyboard/touch interactions, tab handling, tap targets, and axe checks on multiple screen families.

## Deferred work and review limits

- Security headers are explicitly deferred until after slice 15 in `docs/BUILD_PLAN.md`; track them as planned follow-up work rather than treating their current absence as an unexpected regression.
- No tests or executable probes were run: this environment has neither `node` nor `npm`. The review is based on source, documentation, and test inspection; rerun the documented `npm run verify` when a Node 26 environment is available.
- This review does not assess live Cloudflare configuration, production headers, or the deployed revision.