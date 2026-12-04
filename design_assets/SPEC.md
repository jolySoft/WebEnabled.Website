# Web3nabled website: build spec

Status: first cut, agreed with Jol on 1 December 2026. The home banner was replaced on 4 December 2026; see `CHANGELOG.md`. Refinements will follow once real copy is in. Where this spec and a reference screen disagree, the spec wins on behaviour and the reference wins on appearance.

## 1. What is being built

A personal company site for Jol, an independent software engineer who helps companies get the best from their engineering capabilities. The whole site presents as a terminal: a scrollback area, a prompt, and a small set of typed commands that move between screens. It is not a Linux shell and should not pretend to be one. There is no filesystem, no `ls` or `cd`; the commands are the site's own.

The site must be fully usable without a keyboard. Every command that appears on screen is a button, and tapping it types the command into the prompt and runs it.

## 2. Stack

Jol has specified React. Everything else here is a recommendation; if the repo already has a scaffold, follow that instead.

Recommended: Vite, React and TypeScript, with React Router for the URL layer, and content read from the Markdown files in `content/` at build time. Prerender every route to static HTML at build so that each URL returns real content without JavaScript and can be indexed and shared. Hosting has not been decided; prerendered static output keeps every option open and makes deep links work on a plain static host.

Self-host the two font files in `fonts/` rather than loading them from a CDN.

## 3. The shell model

The interface has three parts: a tab bar at the top, the active tab's scrollback in the middle, and a prompt pinned to the bottom.

Tab 1 is the main terminal. It always exists, is labelled `home`, and cannot be closed. Commands that print (see the table below) append their output to the main terminal's scrollback, preceded by an echo of the command, exactly as a terminal would. If such a command is run while another tab is active, switch to tab 1 first and print there.

Commands that open something create a new tab holding a single screen: one service, one client, one project or one article. A tab's identity is its URL path. If a tab for that path is already open, focus it instead of opening a second one. The tab label is the last path segment for clients and projects (`acme`, `billing-rebuild`) and the path without its leading slash for services (`services/agile`). Closing the active tab focuses the tab to its left. Tabs other than tab 1 show their one screen and do not accumulate scrollback.

There is one prompt, and it applies to whichever tab is active.

## 4. Commands and routes

Every screen has exactly one command and one URL, and the two are mechanically related: the command is the URL path with the slashes after the first segment kept and the leading slash dropped (`/clients/acme/billing-rebuild` is `clients acme/billing-rebuild`). The parser should also accept a space in place of the inner slash (`clients acme billing-rebuild`).

| Command | Shows | URL | Where |
|---|---|---|---|
| `home` | Banner, intro and the command list | `/` | main terminal |
| `about` | Who Jol is and how Jol works | `/about` | main terminal |
| `services` | The four services | `/services` | main terminal |
| `services <name>` | One service and the projects tagged with it | `/services/:name` | tab |
| `clients` | Client list | `/clients` | main terminal |
| `clients <client>` | One client and their projects | `/clients/:client` | tab |
| `clients <client>/<project>` | Project case study | `/clients/:client/:project` | tab |
| `writing` | Notes and articles | `/writing` | main terminal |
| `writing <slug>` | One article | `/writing/:slug` | tab |
| `contact` | Email and links | `/contact` | main terminal |
| `cv` | CV summary | `/cv` | main terminal |
| `cv --download` | The CV as a PDF | `/cv.pdf` | file download |

The four service names are `engineering`, `agile`, `training` and `culture`. Client, project and article slugs come from the content folder names.

Built-in commands work on every screen and have no URL of their own.

| Command | Effect |
|---|---|
| `help` | Prints the command table in the main terminal |
| `back` | Goes to the previous screen (browser history back) |
| `close` | Closes the active tab; does nothing on tab 1 |
| `clear` | Clears the main terminal's scrollback |
| `tab <n>` | Focuses tab number n |

### URL behaviour

Running a command pushes its URL onto the browser history, so the browser's back and forward buttons and the `back` command agree. Switching tabs replaces the URL with that tab's path.

Loading a URL directly behaves as if the command had just been typed on a fresh session. A main-terminal URL such as `/about` shows tab 1 with the echo `> about` and its output. A tab URL such as `/clients/acme` shows tab 1 with the home output and tab 2 open and focused on the client. An unknown URL shows tab 1 with the unknown-command message for that path, served with a 404 status where the host allows.

Set the document title per screen, for example `about · Web3nabled` and `acme · clients · Web3nabled`.

## 5. The prompt

The prompt is a real text input with a visually hidden label of "Command". The visible prompt character is `>` in the accent colour, echoing the `>_` of the logo, and the caret should be accent coloured. A blinking underscore caret is welcome but must stop under `prefers-reduced-motion`.

Enter runs the input. Input is trimmed and matched case-insensitively. Tab completes: first the command name, then its argument from the known service, client, project and article slugs; if several match, complete to the common prefix and print the candidates. Up and down arrows walk the command history for the session. Keep focus in the prompt after a command runs on desktop. On touch devices do not auto-focus the prompt on load, because that raises the keyboard over the content.

An unrecognised command prints `! Unknown command: <input>.` followed by `Did you mean <closest>?` when a command is within an edit distance of two, and always `Type help for the full list.` The suggested command and `help` are tappable. See `reference/html/contact-cv-error.html`.

## 6. Tappable commands

Any command shown in output is a `<button>`: the home command list, list rows for clients, services, projects and articles, the "next" row on the about screen, the client and service names on a project, and suggestions in error messages. Activating one writes the full command into the prompt, then runs it, so the visitor sees what they could have typed. A short typing animation is fine on desktop; skip it under `prefers-reduced-motion` and keep the total under 300 ms.

External links (email, LinkedIn, GitHub) are ordinary `<a>` elements, not commands.

## 7. Screens

Each screen has a static reference in `reference/html/` and a screenshot of it in `reference/png/`. The HTML files are design references exported from the design canvas, with inline styles; read exact sizes and colours from them, but do not copy their structure as production code.

| Screen | Reference | Notes |
|---|---|---|
| Home, desktop | `home` | Banner, intro, command list, key hint |
| Home, phone | `home-phone` | Wordmark in the top bar replaces the banner |
| Clients list | `clients-list` | The list pattern; `writing` reuses it |
| Services list | `services-list` | Same pattern with a name and one line each |
| Client | `client` | Optional ASCII logo slot at the right |
| Client, phone | `client-phone` | Two-line project rows, no logo slot |
| Service | `service` | Projects tagged with the service, across clients |
| Project | `project` | Case study; articles reuse this layout |
| About | `about` | The prose pattern, ending in a row of next commands |
| Contact, CV, error | `contact-cv-error` | Three commands run in a row in the main terminal |
| Tab list, phone | `tabs-phone` | Opened by the tab counter in the phone top bar |
| Site map | `sitemap` | Documentation only |
| Command set | `command-set` | Documentation only; the content of `help` |

All text in square brackets in the references is placeholder copy.

## 8. Responsive rules

There is one breakpoint, at 860 px of viewport width.

Above it, the tab bar lists every open tab by number and label, with a close control on each tab except tab 1; if the tabs overflow, the bar scrolls horizontally. The home screen prints the banner. Content is left aligned with 48 px side padding.

At 860 px and below, the tab bar becomes a 48 px top bar. On tab 1 it shows the one-row wordmark at the left and a tab counter such as `[2]` at the right. On any other tab it shows the counter, the tab's path, and a close control. The counter opens the tab list, a full-screen list of open tabs with the current one in inverse video. The home screen omits the banner. Side padding drops to 16 px, every tappable row is at least 44 px tall, and project rows become two lines with the service and year under the title.

## 9. Visual design

All values are in `tokens/tokens.css` and mirrored in `tokens/tokens.json`. The palette is a near-black slate ground, light grey text, a muted grey for secondary text, and one accent, the orange of the business card brightened for contrast on screen. Inverse video, meaning accent background with ground-coloured text, is the only emphasis treatment and is reserved for the logo and the active tab.

There is one typeface, JetBrains Mono NL, in regular and bold, at 15 px on a 24 px line. Headings use a `#` or `##` prefix in the accent colour, as in the references. Do not add shadows, gradients, rounded cards or icons; the close control is the `×` character with an accessible label.

## 10. The logo

`logo/README.md` explains the three versions and when each is used. The banner is five rows of plain keyboard characters, 69 columns wide, set in bold in the accent colour at the body size of 15 px on a 19 px line. Keep every space exactly as it is in `logo/banner.txt`, because the drawing depends on the columns lining up.

## 11. Content

All copy lives in `content/` as Markdown with YAML front matter; `content/README.md` documents each file and field. Files and folders whose names start with an underscore are examples and must be ignored by the build, as must anything with `draft: true`. The site should build and run with only the example content removed, showing sensible empty states such as "No clients listed yet."

## 12. Accessibility

Use real `<button>`, `<a>` and `<input>` elements. The scrollback is a `role="log"` region with `aria-live="polite"` so that command output is announced. The tab bar is a `<nav>` with the active tab marked `aria-current="page"`. The banner is a single element with `role="img"` and `aria-label="Web3nabled"`. Focus is always visible: a 2 px accent outline with a 2 px offset. The prompt is the one exception: its accent caret, shown only while it has focus, is its indicator, with selected text in inverse video (agreed with Jol on 4 December 2026; ADR 0007). All text colours in the tokens meet 4.5:1 on the ground colour. Nothing depends on hover.

## 13. Not decided yet

The domain and hosting, analytics, the real copy for every screen, which clients get an ASCII logo, the CV PDF itself, a favicon and social share image (`logo/banner.svg` is the starting point), and whether scrollback should survive a page reload. The writing section is planned for later: build the routes and the empty state now.

## 14. Done means

A visitor can reach every route in the table by typing, by tapping, and by loading its URL directly. The browser back button, the `back` command and the tab controls stay in agreement. The site is usable with a keyboard alone and with touch alone, at 390 px and at 1440 px wide. Each route's prerendered HTML contains that screen's content. Replacing the files in `content/` changes the site without code changes.
