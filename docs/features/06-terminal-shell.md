# Slice 06: Terminal shell

Status: in review
Branch: `slice/06-terminal-shell`
Issue: #9
PR: #36
Spec sections: §3 (shell model), §5 (prompt, unknown commands), §10 (banner), §12 (accessibility); `reference/html/home.html`, `reference/html/contact-cv-error.html`

## Goal

A visitor sees the terminal: the tab bar, the home screen with the banner, tagline and command list, and a prompt. They can type a command, press Enter, and see it echoed with its output. `clear` empties the screen, and a typo gets the unknown-command message with a suggestion.

## Acceptance criteria

1. [x] `home.md` takes a `commands` list (command and description) for the home screen's command list, loaded and validated like the other fields. (unit: `src/content/loadContent.test.ts`)
2. [x] Session state: a fresh session holds one entry, `home`; running input appends its echo and output; blank input does nothing; `clear` empties the scrollback; unknown input records the suggestion. (unit: `src/terminal/session.test.ts`)
3. [x] The layout has a tab bar (`<nav>`, tab 1 `home` marked `aria-current="page"`), a scrollback with `role="log"` and `aria-live="polite"`, and a prompt input labelled "Command" with a visible `>`. (component: `src/terminal/Terminal.test.tsx`)
4. [x] Pressing Enter echoes `> <input>` and appends the output, then empties the prompt. (component: `src/terminal/Terminal.test.tsx`)
5. [x] The home output shows the banner as one `role="img"` element named "Web3nabled", the tagline, and the command list from `home.md`. (component: `src/terminal/Terminal.test.tsx`)
6. [x] Unknown input prints `! Unknown command: <input>.`, then `Did you mean <closest>?` when there is a suggestion, then `Type help for the full list.` (component: `src/terminal/Terminal.test.tsx`)
7. [x] A command that parses but whose screen comes in a later slice prints `<command>: not available yet.` (component: `src/terminal/Terminal.test.tsx`)
8. [x] The banner is set at 15 px on a 19 px line in the accent colour with `white-space: pre`, so it renders 720 × 152 px (`logo/README.md`). (e2e: `e2e/terminal.spec.ts`)
9. [x] In a real browser: the home screen loads, a typed command runs, and `clear` empties the scrollback; the axe scan stays clean. (e2e: `e2e/terminal.spec.ts`, `e2e/smoke.spec.ts`, `e2e/accessibility.spec.ts`)

## Out of scope

- `help` (slice 06b, split out of this slice).
- Tappable commands: the command list is text until slice 11.
- URLs, titles and history (07), tabs beyond tab 1 (08), the other screens (09, 10).
- Keyboard history, completion and focus rules (12), the phone layout (13).

## Design notes

- **Split.** As planned, slice 06 would have been about 470 lines of production code. `help` moved to a new slice 06b (#35, in Backlog), and the build plan says so.
- **Structure.** `src/terminal/session.ts` is pure state: entries keep what was typed and the parsed command. `Output.tsx` turns a command into what it prints; each later screen adds one case there. Commands that parse but whose screens aren't built print `<command>: not available yet.` using the parser's canonical text. `Prompt.tsx` keeps its own input state, so typing doesn't re-render the scrollback.
- **Landmarks.** The visually hidden `<h1>Web3nabled</h1>` and the prompt sit inside `<main>`, with the scrollback (`role="log"`) between them. The tab bar is the `<nav>`. The tab is a `<button>` that does nothing until slice 08.
- **Scrolling.** New entries scroll into view from their start, so the echo of what you typed stays visible after tall output. Nothing scrolls on first load.
- **Copy.** The home command list comes from `home.md` (`commands`). Two kinds of text stay in code: the system messages whose wording SPEC §5 fixes ("Unknown command", "Did you mean", "Type help for the full list."), and the tab label `1 home` (§3). "not available yet" is temporary and goes away as the screens are built.
- **Not shown yet, on purpose.** The reference's "Type a command, or tap one." (tapping arrives in slice 11), the key hint "Tab completes a command. ↑ recalls the last one." (slice 12) and the prompt placeholder "type a command". Showing the first two now would promise things that don't work yet.
- **Banner.** It is one `role="img"` element with the text of `design_assets/logo/banner.txt`, set at 15 px on 19 px and measured at 720 × 152 px in the browser test. Headless Chromium on Linux draws faint vertical seams in the solid blocks. The reference page shows the same seams when rendered there, so they come from that renderer's font smoothing, not this CSS.
- **Input height.** The prompt input is 44 px tall at every width, as in the reference markup (`reference/html/home.html`).
- **Tests.** Unit and component tests went red first. `e2e/terminal.spec.ts` was written after the component made the behaviour pass: it re-checks it in a real browser and adds the banner's measured size.
- **Self-review.** `/code-review` found:
  - three real issues: the scroll effect hid the top of the screen on load and after tall output; the heading and prompt sat outside the `<main>` landmark; an empty `commands:` line failed the build. All three were fixed test-first.
  - two nits: duplicate home commands would share a React key, fixed by keying rows by position; and the copy question, recorded above.
  - one point not changed: the 44 px input, which matches the reference.

  `/simplify` applied: entries keep the parsed command, the prompt is its own component, `.visually-hidden` moved to `global.css`, and a shared empty-content fixture. Skipped: dropping entry ids.

## How to verify locally

```
npm ci
npm run verify
npm run dev   # then type a command and press Enter; try clear and a typo
```

## Deferred / follow-ups

- Show "Type a command, or tap one." with slice 11 and the key hint with slice 12, both from `home.md`. Decide then whether the prompt placeholder comes from content too.
- `help` is slice 06b (#35).
