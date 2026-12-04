# Build plan

The site is built as a sequence of small vertical slices. Each slice is one branch and one PR, built red, green, refactor, following `docs/WORKFLOW.md`. A slice is done when its PR is merged and the result is deployed to production on Cloudflare Pages.

The product spec is `design_assets/SPEC.md` (referenced below as §n). Slices are ordered so that each one builds on merged work and leaves `main` deployable.

## Status

| # | Slice | Status | Issue | PR |
|---|---|---|---|---|
| 00 | Build plan and process | done | #19 | #3 |
| 01 | Hello world scaffold, CI and deployment | done | #4 | #20 |
| 02 | End-to-end and accessibility gates | done | #5 | #30 |
| 03 | Design tokens, fonts and base styles | done | #6 | #31 |
| 04 | Content loading | done | #7 | #32 |
| 05 | Command parser | done | #8 | #34 |
| 06 | Terminal shell: scrollback, prompt, `home`, `clear` | done | #9 | #36 |
| 06b | Help | done | #35 | #47 |
| 07 | URLs and history | done | #10 | #37 |
| 08 | Tabs | done | #11 | #38 |
| 09 | Prose screens: `about`, `contact`, `cv` | done | #12 | #40 |
| 09b | List screens and the CV download | done | #39 | #48 |
| 10 | Tab screens | done | #13 | #41 |
| 11 | Tappable commands | done | #14 | #42 |
| 12 | Prompt keyboard: history, completion, focus | done | #15 | #43 |
| 13 | Phone layout | done | #16 | #45 |
| 14 | Prerendering and 404 | done | #17 | #46 |
| 15 | Done-means audit | done | #18 | #54 |
| 21 | New home banner (design pack v2) | done | #55 | #56 |
| 16 | Prompt without the focus box | done | #49 | #57 |
| 18 | Prerender check for every route | done | #51 | #58 |
| 19 | Enforce the content trust boundary | in review | #52 | #59 |

Statuses: `todo`, `ready`, `in progress`, `in review`, `done`, `blocked` (with a reason). The board's Ready column is the work queue: Claude takes the top Ready ticket. Each slice also has an issue on the [project board](https://github.com/users/jolySoft/projects/3); see "Project board" in `docs/WORKFLOW.md`.

## Prerequisites (one-off, on the developer machine)

- **Node.js** (current Active LTS) via a version manager such as `nvm` or `fnm`, so `.nvmrc` selects it.
- **GitHub CLI** (`gh`), authenticated with `gh auth login`. Claude uses it to open and inspect PRs and to update the project board, so the token needs the `project` scope (`gh auth refresh -s project`).
- **Playwright browser**: `npx playwright install chromium` after slice 02 (Linux may also need `--with-deps`).
- **Cloudflare**: an account, an API token and two GitHub Actions secrets, `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`, before slice 01's PR is opened (see "Deployment" in `docs/CI.md`).
- Hands-off merging is set up (ADR 0003, "Hands-off merging" in `docs/CI.md`): Claude works as `jolysoft-claude`, Copilot's approval is the one review, and auto-merge merges.

## Slices

### 00. Build plan and process

`CLAUDE.md`, `docs/WORKFLOW.md`, `docs/CI.md`, this plan, ADR 0001, the feature doc template, the PR template, the slice issue template, Copilot review instructions and the `slice` project skill. No code. Slice issues #4 to #18 created on the project board.

### 01. Hello world scaffold, CI and deployment

The foundation every later slice relies on: code, checks and a live site.

- Vite, React and TypeScript (strict) app at the repo root; `src/` for code, `design_assets/` untouched.
- `.nvmrc`, Node entries added to `.gitignore` (`node_modules`, `dist`, `coverage`, Playwright output).
- The page renders a heading "Web3nabled" and the text "Hello, world". Test first: a React Testing Library test that finds the heading by role.
- Vitest with jsdom and coverage thresholds; ESLint (flat config, typescript-eslint, react-hooks, jsx-a11y); Prettier.
- npm scripts: `dev`, `build`, `preview`, `test`, `test:ci`, `lint`, `format`, `format:check`, `typecheck`, `verify`.
- `.github/workflows/ci.yml` implementing gates 1 to 6 of `docs/CI.md`; `.github/dependabot.yml`.
- Deployment to Cloudflare Pages (gates 9 and 10 of `docs/CI.md`), using Wrangler direct upload from the workflow:
  - The workflow creates the Pages project `web3nabled` if it does not exist (production branch `main`).
  - Every PR deploys the built `dist/` as a preview, and the preview URL is posted on the PR.
  - Every push to `main` deploys to production.
  - Smoke check after each deploy: the deployed URL returns 200 and serves the app's HTML shell (title `Web3nabled`). A browser check of the rendered heading comes in slice 02.
  - The Deploy job needs the Verify job, and skips cleanly when Cloudflare secrets are unavailable (Dependabot and fork PRs).
- ADR 0002: hosting on Cloudflare Pages with direct upload from GitHub Actions, not Cloudflare's Git integration, so CI stays the only gate.
- `README.md`: prerequisites, setup, every script, project layout, link to the workflow.
- Confirm the merge style (squash recommended) and record it in `docs/CI.md`.

Done when: a fresh clone runs `npm ci && npm run verify && npm run dev` and shows the page; the PR's CI run is green and its preview URL shows the page; after merge, the production URL shows "Hello, world". The owner keeps merging by hand until they choose to switch on hands-off merging (see `docs/CI.md`).

### 02. End-to-end and accessibility gates

- Playwright configured to run against `vite preview` of the production build; Chromium only.
- Smoke test: loading `/` shows the hello world heading.
- The same smoke test also runs against the PR's Cloudflare preview URL after it deploys.
- `@axe-core/playwright` scan of `/` with zero serious or critical violations.
- CI gates 7 and 8; HTML report and traces uploaded on failure. `verify` runs e2e last.

### 03. Design tokens, fonts and base styles (§9, §10, §12)

- Import `design_assets/tokens/tokens.css`; self-host the two JetBrains Mono NL fonts (no CDN).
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
- `home` (banner as one `role="img"` element, intro, command list), `clear`, and the unknown-command message.
- Desktop banner sizing per `logo/README.md`.
- Commands that parse but whose screens come later print a short "not available yet" line until their slice.

### 06b. Help (§4, §7)

Split out of slice 06 to keep it reviewable. `help` prints the command table from `reference/html/command-set.html` in the main terminal, with its descriptions from a content file, and rows that cannot drift from the parser's commands.

### 07. URLs and history (§4 URL behaviour)

- The browser History API (ADR 0004; React Router was the original plan): running a command pushes its URL; browser back and forward and the `back` command agree.
- Direct loads behave like a fresh session that typed the command.
- Document title per screen (`about · Web3nabled`). Unknown URL shows the unknown-command message.

### 08. Tabs (§3)

- Tab state: open or focus by path, labels, close focuses the left neighbour, `close`, `tab <n>`, tab 1 not closable.
- Printing commands run from another tab switch to tab 1. Switching tabs replaces the URL.
- Tab bar as `<nav>` with `aria-current="page"`, horizontal scroll on overflow.

### 09. Prose screens (§7, §9)

Markdown rendered to HTML at build time (ADR 0005). `about` (title, body with accent `#`/`##` headings, the "next" row), `contact` (label and link rows; external links are plain `<a>`) and `cv` (summary), matched against the reference HTML and PNGs. Empty states when the content is missing. Split from the original slice 09 to keep it reviewable.

### 09b. List screens and the CV download (§7, §11)

`services`, `clients` and `writing` (empty state) lists, with their intro lines from content. `cv --download` serves `/cv.pdf` when the file exists. Empty states when content is missing.

### 10. Tab screens (§7)

`services <name>` (with projects tagged across clients), `clients <client>` (optional ASCII logo slot), `clients <client>/<project>` (case-study headings), `writing <slug>` (reuses the project layout).

### 11. Tappable commands (§6)

Every command shown in output is a `<button>` that writes the command into the prompt and runs it; short typing animation on desktop, none under `prefers-reduced-motion`, total under 300 ms.

### 12. Prompt keyboard (§5)

Up and down history, Tab completion of command names then slugs (common prefix plus candidates), focus kept in the prompt on desktop, no auto-focus on touch, accent caret with blinking underscore that stops under reduced motion.

### 13. Phone layout (§8)

Breakpoint at 860 px: 48 px top bar with wordmark and `[n]` counter, full-screen tab list in inverse video, no banner, 16 px padding, 44 px tap targets, two-line project rows. Add a 390 px touch-phone viewport to the e2e matrix (Chromium). WebKit moves to a follow-up: it needs system libraries that the developer machine lacks without `sudo`, and that CI would install from the unreliable apt mirror.

### 14. Prerendering and 404 (§2, §4)

An ADR (0006; 0003 records hands-off merging, 0004 the URL layer and 0005 Markdown) choosing the prerender approach. Every route prerendered to static HTML containing its content; unknown paths produce a `404.html` page (the file Cloudflare Pages serves automatically for unmatched paths); deep links work on a plain static host. E2e check that each route's HTML contains its content with JavaScript disabled.

### 15. Done-means audit (§14)

Walk the §14 list: every route by typing, tapping and URL; back, `back` and tabs agree; keyboard-only and touch-only; 390 px and 1440 px; prerendered content; content-only changes. Close gaps with tests.


### 16. Prompt without the focus box (§5, §12)

The prompt loses the orange focus outline; its accent caret (the blinking `_` when empty, the accent text caret when typing), shown only while it has focus, is its focus indicator. Every other control keeps the ring. Raised by the owner after review (#49).

### 18. Prerender check for every route (§2, §4, §14)

The prerender browser tests derive every route from the content instead of a fixed sample: each route's file exists with its canonical title, shows its screen with JavaScript off, and one route of each kind hydrates without errors. From the 4 December code review's P2 (#51).

### 19. Enforce the content trust boundary (§11, ADR 0005)

An unsafe link or raw HTML in a content file fails the build: contact links and Markdown links and images use `https:`, `mailto:`, `tel:` or a path on this site, and bodies may not contain raw HTML. ADR 0005 records the choice. The 4 December code review moves to `docs/reviews/`, linked to its tickets. From the review's P3 (#52).

### 21. New home banner (design pack v2) (§2, §8, §10)

Brings in the 4 December design pack (`design_assets/CHANGELOG.md`) and replaces the home banner: 69 × 5 line art in plain keyboard characters, bold, accent, 15 px on 19 px, raw text with every space kept. The whole-pixel-cell rule and block-character notes go, with the tests that assumed them. Numbered 21 because tickets 16 to 20 were raised first; built first at the owner's request.

## Open questions (from SPEC §13)

Custom domain, analytics, real copy, client ASCII logos, the CV PDF, favicon and share image, and whether scrollback survives a reload. None block slices 01 to 13.

**Hosting (decided):** Cloudflare Pages, deployed from slice 01 onward. It serves a static build, uses `404.html` for unmatched paths and gives every PR a preview URL. A custom domain and security headers will be added as slices after 15, each with its own issue.

**Hands-off runner (chosen, not yet scheduled):** a GitHub Action running Claude Code. It starts on PR merge, on Copilot review and on a timer, and takes the next Ready ticket. The owner first watches several slices run with themselves in the loop (owner starts each slice and merges by hand). The runner and the hands-off ruleset changes are then added as their own slice.
