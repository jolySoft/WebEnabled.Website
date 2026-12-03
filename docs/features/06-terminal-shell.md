# Slice 06: Terminal shell

Status: in progress
Branch: `slice/06-terminal-shell`
Issue: #9
PR: #
Spec sections: §3 (shell model), §5 (prompt, unknown commands), §10 (banner), §12 (accessibility); `reference/html/home.html`, `reference/html/contact-cv-error.html`

## Goal

A visitor sees the terminal: the tab bar, the home screen with the banner, tagline and command list, and a prompt. They can type a command, press Enter, and see it echoed with its output. `clear` empties the screen, and a typo gets the unknown-command message with a suggestion.

## Acceptance criteria

1. [ ] `home.md` takes a `commands` list (command and description) for the home screen's command list, loaded and validated like the other fields. (unit: `src/content/loadContent.test.ts`)
2. [ ] Session state: a fresh session holds one entry, `home`; running input appends its echo and output; blank input does nothing; `clear` empties the scrollback; unknown input records the suggestion. (unit: `src/terminal/session.test.ts`)
3. [ ] The layout has a tab bar (`<nav>`, tab 1 `home` marked `aria-current="page"`), a scrollback with `role="log"` and `aria-live="polite"`, and a prompt input labelled "Command" with a visible `>`. (component: `src/terminal/Terminal.test.tsx`)
4. [ ] Pressing Enter echoes `> <input>` and appends the output, then empties the prompt. (component: `src/terminal/Terminal.test.tsx`)
5. [ ] The home output shows the banner as one `role="img"` element named "Web3nabled", the tagline, and the command list from `home.md`. (component: `src/terminal/Terminal.test.tsx`)
6. [ ] Unknown input prints `! Unknown command: <input>.`, then `Did you mean <closest>?` when there is a suggestion, then `Type help for the full list.` (component: `src/terminal/Terminal.test.tsx`)
7. [ ] A command that parses but whose screen comes in a later slice prints `<command>: not available yet.` (component: `src/terminal/Terminal.test.tsx`)
8. [ ] The banner is set at 15 px on a 19 px line in the accent colour with `white-space: pre`, so it renders 720 × 152 px (`logo/README.md`). (e2e: `e2e/terminal.spec.ts`)
9. [ ] In a real browser: the home screen loads, a typed command runs, and `clear` empties the scrollback; the axe scan stays clean. (e2e: `e2e/terminal.spec.ts`, `e2e/smoke.spec.ts`, `e2e/accessibility.spec.ts`)

## Out of scope

- `help` (slice 06b, split out of this slice).
- Tappable commands: the command list is text until slice 11.
- URLs, titles and history (07), tabs beyond tab 1 (08), the other screens (09, 10).
- Keyboard history, completion and focus rules (12), the phone layout (13).

## Design notes

## How to verify locally

```
npm ci
npm run verify
npm run dev   # then type a command and press Enter; try clear and a typo
```

## Deferred / follow-ups
