# Slice 19: Enforce the content trust boundary

Status: in progress
Branch: `slice/19-content-trust`
Issue: #52
PR: #
Spec sections: §11 (content); ADR 0005 (Markdown rendered at build time); `docs/code-review.md` P3

## Goal

The content's trust boundary is enforced at build time, not only written down. An unsafe link or raw HTML in a content file fails the build, as a misspelt command already does.

## Acceptance criteria

1. [ ] Contact links must be `https:`, `mailto:` or `tel:` (or a path on this site); anything else, such as `javascript:` or `http:`, fails the build with the file and link named. (unit: `src/content/loadContent.test.ts`)
2. [ ] Links and images in Markdown bodies are held to the same allowlist, in every file with a body (pages, services, clients, projects, articles, help). (unit: `src/content/loadContent.test.ts`)
3. [ ] Raw HTML in a body, block or inline (`<script>`, `<img onerror>`, comments too), fails the build, so event handlers and scripts never reach the page. (unit: `src/content/loadContent.test.ts`)
4. [ ] ADR 0005 records the choice (reject raw HTML rather than sanitise), and the content README says what is allowed. (docs)
5. [ ] `docs/code-review.md` moves to `docs/reviews/2026-12-04.md`, each recommendation linked to its ticket. (docs)

## Out of scope

A CMS or other content authors: revisit ADR 0005 before either.

## Design notes

## How to verify locally

```
npm ci
npm run verify
```

Then put `[x](javascript:alert(1))` or `<b>hi</b>` in `design_assets/content/about.md` and run `npm run build`: it fails, naming the file.

## Deferred / follow-ups
