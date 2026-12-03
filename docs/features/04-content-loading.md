# Slice 04: Content loading

Status: in progress
Branch: `slice/04-content-loading`
Issue: #7
PR: #
Spec sections: §11 (content), `design_assets/content/README.md`

## Goal

The build reads every Markdown file in `design_assets/content/` into typed models that later slices render, and it fails with a clear message naming the file and field when content is wrong. Nothing about the site's copy is hard-coded.

## Acceptance criteria

Unit tests use small fixtures, never the real content.

1. [ ] Front matter is split from the body and parsed as YAML; a file with no front matter or invalid YAML is an error naming the file. (unit: `src/content/frontMatter.test.ts`)
2. [ ] `home.md`, `about.md`, `cv.md` and `contact.md` load into typed models; any of them may be missing, so later screens can show an empty state. (unit: `src/content/loadContent.test.ts`)
3. [ ] Services, clients, projects and articles load with slugs taken from file and folder names. (unit: `src/content/loadContent.test.ts`)
4. [ ] Files and folders whose names start with an underscore, and files with `draft: true`, are ignored. A draft client hides its projects. (unit: `src/content/loadContent.test.ts`)
5. [ ] Services, clients and each client's projects are sorted by `order`, with the slug breaking ties; articles are sorted by date, newest first. (unit: `src/content/loadContent.test.ts`)
6. [ ] A project's body is split into its `## the problem`, `## what I did` and `## the outcome` sections, any of which may be missing. (unit: `src/content/loadContent.test.ts`)
7. [ ] A client with `logo: logo.txt` gets that file's text; a missing logo file is an error. (unit: `src/content/loadContent.test.ts`)
8. [ ] Validation reports every problem at once, each naming its file: missing or wrongly typed required fields, a project service that is not a loaded service, a service whose `name` differs from its file name, an article date that is not `YYYY-MM-DD`, and a slug that is not lowercase with hyphens. (unit: `src/content/loadContent.test.ts`)
9. [ ] The build reads `design_assets/content/` from disk and exposes the result to the app as the `virtual:content` module. (unit: `build/content.test.ts`)
10. [ ] Invalid content fails `npm run build` with the validation message, even before any screen imports the content. (unit: `build/content.test.ts`)
11. [ ] The real content in `design_assets/content/` passes validation. (gate: `npm run build`)

## Out of scope

- Rendering Markdown or showing any content on screen (slice 06 onward). Bodies are kept as trimmed Markdown text.
- `cv.pdf` and `cv --download` (slice 09).
- Validating slugs typed at the prompt (slice 05 uses these models).

## Design notes

## How to verify locally

```
npm ci
npm run verify
```

To see a build error, add a service file with no `summary`, run `npm run build`, and then delete the file.

## Deferred / follow-ups
