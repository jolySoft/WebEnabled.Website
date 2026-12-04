# Content

Every piece of copy on the site lives here as a Markdown file with YAML front matter. The build reads this folder; nothing is hard-coded in components. To change the site, edit these files.

Two rules apply everywhere. A file or folder whose name starts with an underscore is an example and is ignored by the build. Any file with `draft: true` in its front matter is ignored too. Slugs, which become the URL and the command argument, come from the file or folder name, so keep names lowercase with hyphens: `acme-media`, `billing-rebuild`.

## Files

| File | Screen | Command |
|---|---|---|
| `home.md` | Home intro line | `home` |
| `about.md` | About | `about` |
| `contact.md` | Contact links | `contact` |
| `cv.md` | CV summary | `cv` |
| `cv.pdf` | The downloadable CV (add this file) | `cv --download` |
| `lists.md` | The lines around the services, clients and writing lists | `services`, `clients`, `writing` |
| `services/<name>.md` | One file per service | `services <name>` |
| `clients/<client>/index.md` | One folder per client | `clients <client>` |
| `clients/<client>/projects/<project>.md` | One file per project | `clients <client>/<project>` |
| `clients/<client>/logo.txt` | Optional ASCII logo for that client | shown on the client screen |
| `writing/<slug>.md` | One file per article | `writing <slug>` |

## Front matter fields

`about.md` and `cv.md` take a `title` and a Markdown body. The about screen shows its title; the cv screen shows only the body. `cv.md` can take `download`, the line shown beside `cv --download` under the body when `cv.pdf` is in this folder. `about.md` can also take `next`, a list of commands shown after it (`next: [services, clients, contact, cv]`); each must be a command the site knows, or the build fails. Headings in a body get their `#` prefix from the site, so write them as ordinary Markdown headings.

`help.md` takes `commands`, one `command: description` line for every command the help table lists (quote those with `<` or `--`, such as `"services <name>"`), and `keys`, the line describing Tab and the arrow keys. Its body is the footnote under the table. The build fails if a command is missing or isn't a command.

`lists.md` takes `services`, `clients` and `writing`, each with an `intro` (shown above the list), a `footnote` (shown under it) and `empty` (shown instead when there is nothing to list). `clients` also takes `projects`, the wording of each client's project count. In any of these lines, `{count}` becomes the number of items, and `{count client|clients}` the number followed by the singular or plural word. Quote a line that contains `<` or starts with `{`.

`cv.pdf` is served at `/cv.pdf` for `cv --download` when it is in this folder; without it the command says there is nothing there yet.

`home.md` takes `tagline` (the intro line under the banner) and `commands`, the list shown on the home screen, each with the `command` to show and a one-line `description`.

Services take `name` (the word shown in lists, matching the file name), `order` (a number, ascending) and `summary` (one line, shown in the services list). The body is the longer description shown on the service's own screen.

Clients take `name` (as it should be displayed), `sector`, `years` (free text such as "2023 to 2025"), `role` (your role there), and `order`. Set `logo: logo.txt` to show an ASCII logo from the same folder; leave it out to show the name only. A client logo should be at most 30 columns wide and 6 rows tall. The body is the two or three line introduction.

Projects take `title`, `year`, `role`, `order`, and `services`, a list of one or more of `engineering`, `agile`, `training` and `culture`. The services list is what makes a project appear on that service's screen. The body uses three second-level headings, `## the problem`, `## what I did` and `## the outcome`; any of them can be omitted. Everything goes under one of them: text before the first, or under any other `##` heading, fails the build, so nothing is silently left off the site. Use `###` or lower for headings inside a section.

Articles take `title`, `date` (YYYY-MM-DD) and `summary`. The body is free Markdown.

`contact.md` takes a `links` list, each with a `label`, the `text` to display and the `href` to open.

Links, here and in any body, must start `https:`, `mailto:` or `tel:`, or be a path on this site such as `/about`. Bodies are Markdown only: raw HTML (tags or comments) fails the build. Both rules keep anything unsafe off the page (ADR 0005).

## Getting started

Copy `clients/_example-client` to a folder named for the client, remove the underscore from the project file name too, replace the bracketed text, and delete `draft: true`. Do the same with `writing/_example-article.md` for an article.
