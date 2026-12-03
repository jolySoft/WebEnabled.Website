# Slice 04: Content loading

Status: in review
Branch: `slice/04-content-loading`
Issue: #7
PR: #32
Spec sections: §11 (content), `design_assets/content/README.md`

## Goal

The build reads every Markdown file in `design_assets/content/` into typed models that later slices render, and it fails with a clear message naming the file and field when content is wrong. Nothing about the site's copy is hard-coded.

## Acceptance criteria

Unit tests use small fixtures, never the real content.

1. [x] Front matter is split from the body and parsed as YAML; a file with no front matter or invalid YAML is an error naming the file. (unit: `src/content/frontMatter.test.ts`)
2. [x] `home.md`, `about.md`, `cv.md` and `contact.md` load into typed models; any of them may be missing, so later screens can show an empty state. (unit: `src/content/loadContent.test.ts`)
3. [x] Services, clients, projects and articles load with slugs taken from file and folder names. (unit: `src/content/loadContent.test.ts`)
4. [x] Files and folders whose names start with an underscore, and files with `draft: true`, are ignored. A draft client hides its projects. (unit: `src/content/loadContent.test.ts`)
5. [x] Services, clients and each client's projects are sorted by `order`, with the slug breaking ties; articles are sorted by date, newest first. (unit: `src/content/loadContent.test.ts`)
6. [x] A project's body is split into its `## the problem`, `## what I did` and `## the outcome` sections, any of which may be missing. (unit: `src/content/loadContent.test.ts`)
7. [x] A client with `logo: logo.txt` gets that file's text; a missing logo file is an error. (unit: `src/content/loadContent.test.ts`)
8. [x] Validation reports every problem at once, each naming its file: missing or wrongly typed required fields, a project service that is not a loaded service, a service whose `name` differs from its file name, an article date that is not `YYYY-MM-DD`, and a slug that is not lowercase with hyphens. (unit: `src/content/loadContent.test.ts`)
9. [x] The build reads `design_assets/content/` from disk and exposes the result to the app as the `virtual:content` module. (unit: `vite-plugins/content.test.ts`)
10. [x] Invalid content fails `npm run build` with the validation message, even before any screen imports the content. (unit: `vite-plugins/content.test.ts`)
11. [x] The real content in `design_assets/content/` passes validation. (gate: `npm run build`)

## Out of scope

- Rendering Markdown or showing any content on screen (slice 06 onward). Bodies are kept as trimmed Markdown text.
- `cv.pdf` and `cv --download` (slice 09).
- Validating slugs typed at the prompt (slice 05 uses these models).

## Design notes

- Two layers. `src/content/` is pure: `loadContent(files)` takes file text keyed by path and returns `Content` (`src/content/types.ts`), so it is tested with in-memory fixtures and can be reused by the prerender step (slice 14). `vite-plugins/content.ts` is the Node side: it reads the folder and serves the result as `virtual:content`, and `vite.config.ts` registers it.
- Validation runs in the plugin's `buildStart`, so `npm run build` (and `npm run dev`) fails on bad content now, before any screen imports it. Problems are collected rather than thrown one at a time, so one build shows everything to fix, each prefixed with its file.
- The folder is `vite-plugins/`, not `build/`, because `.gitignore` ignores `build/`.
- Front matter uses the `yaml` package (YAML 1.2 core schema), so `date: 2026-01-01` stays text and needs no conversion. No Markdown is rendered yet; bodies are trimmed Markdown text and a project also gets its three sections split out.
- Single-file screens (`home`, `about`, `cv`, `contact`) are `undefined` when the file is missing or a draft, so screens can show empty states (§11). Unknown files such as `README.md` and `cv.pdf` are ignored. Only `.md` and `.txt` files are read.
- `year` accepts `2024` as well as `"2024"` and keeps it as text, since YAML reads an unquoted year as a number.
- A project's services are checked against the services actually loaded, so a project tagged with a drafted service is an error rather than a silent gap on the service screen.
- The plugin reads and checks the folder once per build and reuses the result for `virtual:content`. It registers every content file as a watch file, so editing content in `npm run dev` reloads it; a newly added file needs a dev-server restart.
- A draft client's `index.md` excludes the client's whole folder, the same way an underscore does, so its unfinished projects are never checked.
- Self-review. `/code-review` found two real bugs: a draft client's unfinished projects still failed the build, and `order: .nan` slipped through as `null`. It also found five nits: slug checks ran on drafts, impossible dates passed, `##` inside code fences split sections, a byte order mark broke parsing, and a trailing slash on the folder broke every key. All seven went red, then green. Its eighth point, slice size, is answered below. `/simplify` applied: each file is parsed once, the folder is loaded once per build, Node's `glob` is used with parallel reads, class fields replace constructor parameter properties (so Node can run the loader directly), and the front matter pattern is simpler. Skipped: maps and sets for lookups (tens of files), the `yaml` document API for the mapping check, and replacing the section splitter with a Markdown renderer's tokens (there is no renderer yet; revisit when one arrives).
- Size: about 410 lines of production code (85 of them type declarations) and about 400 of tests and fixtures. Splitting the 45-line plugin into its own slice would not make either half easier to review.

## How to verify locally

```
npm ci
npm run verify
```

To see a build error, add a service file with no `summary`, run `npm run build`, and then delete the file.

## Deferred / follow-ups

- When a Markdown renderer arrives (slice 09 or 10), split project sections on its heading tokens instead of the line scanner.
- New content files need a dev-server restart to be picked up.
