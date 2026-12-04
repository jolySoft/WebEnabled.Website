# Slice 19: Enforce the content trust boundary

Status: in review
Branch: `slice/19-content-trust`
Issue: #52
PR: #59
Spec sections: §11 (content); ADR 0005 (Markdown rendered at build time); `docs/reviews/2026-12-04.md` P3

## Goal

The content's trust boundary is enforced at build time, not only written down. An unsafe link or raw HTML in a content file fails the build, as a misspelt command already does.

## Acceptance criteria

1. [x] Contact links must be `https:`, `mailto:` or `tel:` (or a path on this site); anything else, such as `javascript:` or `http:`, fails the build with the file and link named. (unit: `src/content/loadContent.test.ts`)
2. [x] Links and images in Markdown bodies are held to the same allowlist, in every file with a body (pages, services, clients, projects, articles, help). (unit: `src/content/loadContent.test.ts`)
3. [x] Raw HTML in a body, block or inline (`<script>`, `<img onerror>`, comments too), fails the build, so event handlers and scripts never reach the page. (unit: `src/content/loadContent.test.ts`)
4. [x] ADR 0005 records the choice (reject raw HTML rather than sanitise), and the content README says what is allowed. (docs)
5. [x] `docs/code-review.md` moves to `docs/reviews/2026-12-04.md`, each recommendation linked to its ticket. (docs)

## Out of scope

A CMS or other content authors: revisit ADR 0005 before either.

## Design notes

- **One checker for every body.** The loader walks each body's Markdown tokens with marked's own lexer, the parser that renders it, so what is checked is exactly what would be rendered. It runs as each file is read, so pages, services, clients, projects, articles and help are all covered with no list to keep in step.
- **Reject rather than sanitise** (ADR 0005). Owner content doesn't need raw HTML, a rule is easier to explain than a sanitiser's allowlist, and nothing unexpected can reach the page. Raw HTML is reported once per file, naming the first tag (`<b>` and `</b>` are one mistake).
- **Links.** `https://`, `mailto:` and `tel:`, or a path on this site (`/…` or `#…`), for Markdown links and images and for contact links. `http:` is refused too: the site is served over https and shouldn't link out insecurely. A problem names the file (and the contact link's position) and the link.
- **Links are judged as a browser reads them** (after `/code-review`). Backslashes, control characters and character references are refused outright: a browser turns `/\evil.example`, `/<tab>/evil.example` and `/&#47;evil.example` into `//evil.example`, which leaves the site. What is left is parsed with `URL`: a path must resolve to this site's origin, and an absolute link must really be `https://` (`https:evil.example` is refused).
- **Clear messages.** A bare `www.example.com`, which Markdown turns into an `http:` link, is quoted as written with the fix (`write https://www.example.com`). A raw-HTML error suggests backticks, since a placeholder like `<client>` in prose reads as a tag.
- **Only shown bodies are checked.** `home.md`, `lists.md` and `contact.md` use their front matter only, so a note in their bodies doesn't fail the build.
- **Front-matter text** (`<name>` in help and lists) is not HTML: React prints it as text, so it is outside this boundary.
- **The review** moved to `docs/reviews/2026-12-04.md`, with P2 linked to #51 (slice 18) and P3 to #52 (this slice). Its note on security headers stays open, to be raised as their own slice.
- **Tests.** The loader tests went red first, including for each bypass `/code-review` found; the real content still builds unchanged.
- **Self-review.** `/code-review` found two real bypasses (backslash and control characters in a path, and character references in a body link), fixed test-first, and three nits, all fixed (www. autolinks, unshown bodies, the placeholder hint).

## How to verify locally

```
npm ci
npm run verify
```

Then put `[x](javascript:alert(1))` or `<b>hi</b>` in `design_assets/content/about.md` and run `npm run build`: it fails, naming the file.

## Deferred / follow-ups

- Security headers (a Content-Security-Policy would add a second layer): their own slice, still to be raised.
