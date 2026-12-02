# Build plan

The site is built as a sequence of small vertical slices. Each slice is one branch and one PR, built red, green, refactor, following `docs/WORKFLOW.md`. Work pauses after each PR until it is reviewed and merged.

The product spec is `design_assets/SPEC.md` (referenced below as §n). Slices are ordered so that each one builds on merged work and leaves `main` deployable.

## Status

| # | Slice | Status | Issue | PR |
|---|---|---|---|---|
| 00 | Build plan and process | in review | | #3 |
| 01 | Hello world scaffold and CI | todo | #4 | |
| 02 | End-to-end and accessibility gates | todo | #5 | |
| 03 | Design tokens, fonts and base styles | todo | #6 | |
| 04 | Content loading | todo | #7 | |
| 05 | Command parser | todo | #8 | |
| 06 | Terminal shell: scrollback, prompt, `home`, `help`, `clear` | todo | #9 | |
| 07 | URLs and history | todo | #10 | |
| 08 | Tabs | todo | #11 | |
| 09 | Main-terminal screens | todo | #12 | |
| 10 | Tab screens | todo | #13 | |
| 11 | Tappable commands | todo | #14 | |
| 12 | Prompt keyboard: history, completion, focus | todo | #15 | |
| 13 | Phone layout | todo | #16 | |
| 14 | Prerendering and 404 | todo | #17 | |
| 15 | Done-means audit | todo | #18 | |

Statuses: `todo`, `in progress`, `in review`, `done`, `blocked` (with a reason). Each slice also has an issue on the [project board](https://github.com/users/jolySoft/projects/3); see "Project board" in `docs/WORKFLOW.md`.

## Prerequisites (one-off, on the developer machine)

- **Node.js** (current Active LTS) via a version manager such as `nvm` or `fnm`, so `.nvmrc` selects it.
- **GitHub CLI** (`gh`), authenticated with `gh auth login`. Claude uses it to open and inspect PRs and to update the project board, so the token needs the `project` scope (`gh auth refresh -s project`).
- **Project board access**: covered by the `gh` scope above.
- **Playwright browser**: `npx playwright install chromium` after slice 02 (Linux may also need `--with-deps`).
- Branch protection on `main`, configured after slice 01 merges (see `docs/CI.md`).

## Slices

### 00. Build plan and process (this PR)

`CLAUDE.md`, `docs/WORKFLOW.md`, `docs/CI.md`, this plan, ADR 0001, the feature doc template, the PR template, the slice issue template, Copilot review instructions and the `slice` project skill. No code. Slice issues #4 to #18 created on the project board.

### 01. Hello world scaffold and CI

The foundation every later slice relies on.

- Vite, React and TypeScript (strict) app at the repo root; `src/` for code, `design_assets/` untouched.
- `.nvmrc`, Node entries added to `.gitignore` (`node_modules`, `dist`, `coverage`, Playwright output).
- The page renders a heading "Web3nabled" and the text "Hello, world". Test first: a React Testing Library test that finds the heading by role.
- Vitest with jsdom and coverage thresholds; ESLint (flat config, typescript-eslint, react-hooks, jsx-a11y); Prettier.
- npm scripts: `dev`, `build`, `preview`, `test`, `test:ci`, `lint`, `format`, `format:check`, `typecheck`, `verify`.
- `.github/workflows/ci.yml` implementing gates 1 to 6 of `docs/CI.md`; `.github/dependabot.yml`.
- `README.md`: prerequisites, setup, every script, project layout, link to the workflow.
- Confirm the merge style (squash recommended) and record it in `docs/CI.md`.

Done when: a fresh clone runs `npm ci && npm run verify && npm run dev` and shows the page; the PR's CI run is green; the owner can enable branch protection against the CI check.

### 02. End-to-end and accessibility gates

- Playwright configured to run against `vite preview` of the production build; Chromium only.
- Smoke test: loading `/` shows the hello world heading.
- `@axe-core/playwright` scan of `/` with zero serious or critical violations.
- CI gates 7 and 8; HTML report and traces uploaded on failure. `verify` runs e2e last.

### 03. Design tokens, fonts and base styles (§9, §10, §12)

- Import `design_assets/tokens/tokens.css`; self-host the two JetBrains Mono NL fonts (no CDN, no subsetting of U+2580 to U+259F).
- Global styles: ground colour, 15 px on 24 px type, 2 px accent focus outline with 2 px offset.
- Tests: computed styles on the root and a focused button (component or e2e); fonts served from the site's own origin (e2e request check).

### 04. Content loading (§11, `content/README.md`)

- Build-time loader for `design_assets/content/`: Markdown with YAML front matter into typed models (home, about, contact, cv, services, clients, projects, articles).
- Ignore underscore-prefixed files and folders and anything with `draft: true`. Slugs from file and folder names. Sort by `order` (articles by date, newest first).
- Validation with clear build errors for missing required fields or unknown service names.
- Pure, heavily unit-tested; fixtures in a test folder, not the real content.

### 05. Command parser (§4, §5)

Pure TypeScript, no UI:

- Parse input (trimmed, case-insensitive) into a command, accepting `clients acme/billing-rebuild` and `clients acme billing-rebuild`.
- Two-way mapping between commands and URL paths for every row of the §4 table, plus built-ins (`help`, `back`, `close`, `clear`, `tab <n>`).
- Validation against known slugs from slice 04.
- Unknown input: the `! Unknown command` result with a suggestion within edit distance 2.
- Where each command renders: main terminal, tab, download or built-in.

### 06. Terminal shell (§3, §5, §12)

- Layout: tab bar (tab 1 only for now), scrollback as `role="log"` with `aria-live="polite"`, prompt input with a hidden "Command" label and `>` prompt.
- Enter runs a command: echo `> cmd`, then output appended to scrollback.
- `home` (banner as one `role="img"` element, intro, command list), `help` (the command table), `clear`, and the unknown-command message.
- Desktop banner sizing per `logo/README.md`.

### 07. URLs and history (§4 URL behaviour)

- React Router: running a command pushes its URL; browser back and forward and the `back` command agree.
- Direct loads behave like a fresh session that typed the command.
- Document title per screen (`about · Web3nabled`). Unknown URL shows the unknown-command message.

### 08. Tabs (§3)

- Tab state: open or focus by path, labels, close focuses the left neighbour, `close`, `tab <n>`, tab 1 not closable.
- Printing commands run from another tab switch to tab 1. Switching tabs replaces the URL.
- Tab bar as `<nav>` with `aria-current="page"`, horizontal scroll on overflow.

### 09. Main-terminal screens (§7)

`about`, `services`, `clients`, `contact`, `cv`, `writing` (empty state), matched against the reference HTML and PNGs. External links are plain `<a>`. `cv --download` serves `/cv.pdf` when the file exists. Empty states when content is missing.

### 10. Tab screens (§7)

`services <name>` (with projects tagged across clients), `clients <client>` (optional ASCII logo slot), `clients <client>/<project>` (case-study headings), `writing <slug>` (reuses the project layout).

### 11. Tappable commands (§6)

Every command shown in output is a `<button>` that writes the command into the prompt and runs it; short typing animation on desktop, none under `prefers-reduced-motion`, total under 300 ms.

### 12. Prompt keyboard (§5)

Up and down history, Tab completion of command names then slugs (common prefix plus candidates), focus kept in the prompt on desktop, no auto-focus on touch, accent caret with blinking underscore that stops under reduced motion.

### 13. Phone layout (§8)

Breakpoint at 860 px: 48 px top bar with wordmark and `[n]` counter, full-screen tab list in inverse video, no banner, 16 px padding, 44 px tap targets, two-line project rows. Add WebKit and a 390 px viewport to the e2e matrix.

### 14. Prerendering and 404 (§2, §4)

ADR 0002 choosing the prerender approach. Every route prerendered to static HTML containing its content; unknown paths produce a `404.html` page (the file Cloudflare Pages serves automatically for unmatched paths); deep links work on a plain static host. E2e check that each route's HTML contains its content with JavaScript disabled.

### 15. Done-means audit (§14)

Walk the §14 list: every route by typing, tapping and URL; back, `back` and tabs agree; keyboard-only and touch-only; 390 px and 1440 px; prerendered content; content-only changes. Close gaps with tests. Hosting and deployment are added as their own slices once decided (§13).

## Open questions (from SPEC §13)

Domain, analytics, real copy, client ASCII logos, the CV PDF, favicon and share image, and whether scrollback survives a reload. None block slices 01 to 13.

**Hosting (leaning):** Cloudflare Pages. It serves a static build, uses `404.html` for unmatched paths and gives every PR a preview URL. This fits the prerendered output of slice 14. Deployment slices (Pages project and PR previews, production deploys from `main`, custom domain and headers) will be added after slice 15, each with its own issue.
