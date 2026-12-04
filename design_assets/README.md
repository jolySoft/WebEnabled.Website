# Web3nabled website: design hand-off

This folder holds everything needed to build the first cut of the Web3nabled site. It was produced from the design canvas at https://claude.ai/artifact/MmZym3bpqeADURyQbp67aF, which remains the place to review or change the design.

Start with `SPEC.md`. It describes how the site behaves and points to the other files as it goes.

| Path | What it is |
|---|---|
| `SPEC.md` | The build spec: shell model, commands and routes, responsive rules, accessibility, open questions |
| `tokens/` | Colour, type, spacing and size values as CSS custom properties and as JSON |
| `logo/` | The logo as a five-row text banner, a three-row plain ASCII version, and an SVG of the banner, with usage notes |
| `CHANGELOG.md` | What has changed in this folder since the first hand-off |
| `fonts/` | JetBrains Mono NL regular and bold (WOFF2) and its licence |
| `content/` | The content model: one Markdown file per screen, with example client, project and article files to copy |
| `reference/html/` | Static reference pages for each screen, exported from the canvas |
| `reference/png/` | Screenshots of those pages at 1440 × 900 (desktop) and 390 × 844 (phone) |
| `BusinessCard_webenabled.jpg` | The original business card the logo was taken from |

The reference pages load the fonts by relative path, so they open correctly straight from this folder.

Everything in square brackets in the references and the content files is placeholder copy, to be replaced by Jol.
