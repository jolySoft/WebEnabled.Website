# Slice 12: Prompt keyboard

Status: in review
Branch: `slice/12-prompt-keyboard`
Issue: #15
PR: #43
Spec sections: §5 (the prompt)

## Goal

The prompt behaves like a terminal's. ↑ and ↓ walk back and forth through this visit's commands, Tab completes commands and their arguments, focus stays in the prompt on desktop, and the caret is the accent `_` of the logo.

## Acceptance criteria

1. [x] History: each command run is remembered. ↑ recalls older ones and ↓ newer ones, and going past the newest gives back what was being typed. Repeats of the last command and blank input are not added. (unit: `src/terminal/recall.test.ts`)
2. [x] Completion: Tab completes the command name, then its argument from the known service, client, project and article slugs (`clients acme/` then a project). A single match completes in full; several complete to their common prefix and list the candidates. (unit: `src/terminal/complete.test.ts`)
3. [x] In the prompt: ↑ and ↓ recall history, and Tab completes in place. When several match, the candidates are printed once in the main terminal as tappable commands. Tab stays in the prompt only when it completes something; otherwise it moves focus on, so the prompt is never a keyboard trap. (component: `src/terminal/Terminal.test.tsx`)
4. [x] Focus: on desktop the prompt is focused on load and after a command runs, including a mouse tap. On touch devices the prompt is not focused on load, so the keyboard doesn't cover the content. (component: `src/terminal/Terminal.test.tsx`)
5. [x] The caret is accent coloured. An empty, focused prompt shows a blinking accent `_` that stops blinking under `prefers-reduced-motion`. (e2e: `e2e/prompt.spec.ts`)
6. [x] In a real browser, history and completion work from the keyboard, and the axe scan stays clean. (e2e: `e2e/prompt.spec.ts`)

## Out of scope

- The phone layout (slice 13).
- `help` (slice 06b): until then `help` completes but prints "not available yet".

## Design notes

- **History** (`src/terminal/recall.ts`). Pure, for this visit only. Both typed and tapped commands are remembered; blank input and repeats of the last command are not. Edits to a recalled command are kept while walking the history, as readline does, until a command runs.
- **Completion** (`src/terminal/complete.ts`). Pure. It completes the command name first, then its argument from the known slugs, so slugs can't drift from the content. A single match completes in full, and a command that takes an argument (including `cv`, for `--download`) gets its trailing space. Several matches complete to their common prefix and are listed once per input as tappable commands. Repeated spaces count as one, and a space may stand for the slash before a project. The dozen command names are listed here, not derived from `allCommands`, to keep completion word by word; their arguments come from `Known`.
- **Tab and accessibility.** Tab is intercepted only when it completes something, so it moves focus on from an empty prompt or from input with nothing to complete (WCAG 2.1.2). Shift+Tab is never intercepted. Keys are left alone while an input method composes.
- **Focus.** On desktop (`(hover: hover) and (pointer: fine)`), the prompt is focused on load and after a mouse tap. A keyboard tap returns focus to the prompt only if its button was replaced. On touch nothing is auto-focused, so the keyboard doesn't cover the content. A tap's refocus is applied when its own command runs.
- **Caret.** The accent `_` is drawn over an empty, focused prompt, where the native caret is hidden. Once text is typed, the native accent caret shows. The underscore blinks with a `steps(1)` animation that stops under reduced motion.
- **Tests.** Unit and component tests went red first. The browser test for the caret went red before the caret existed. The focus-ring browser test now starts from an element just before its probe, because the prompt holds focus from load on desktop.
- **Self-review.** `/code-review` found five real issues, all fixed test-first:
  - Candidates were run together ("clearclientsclose").
  - Tab still trapped focus when nothing completed.
  - Repeated Tab printed duplicate lists.
  - Completion broke on repeated spaces.
  - Keys broke IME composition.

  It also found nits, all fixed: the caret showed while unfocused, edits to recalled commands were lost, `cv` couldn't reach `--download`, and a tap's refocus could be used up by another change. That last one was fixed by restructuring, without a test, because it needs a browser history move timed inside the typing animation. `/simplify` applied a clearer completion branch and one `RecallStep` type. Skipped: completing from `allCommands` (see above).

## How to verify locally

```
npm ci
npm run verify
npm run dev   # type ab, press Tab; run about, press Up; type clients and press Tab twice
```

## Deferred / follow-ups

- The key hint ("Tab completes a command. ↑ recalls the last one.") can now be shown on home, from `home.md`, along with slice 11's "Type a command, or tap one.". Suggest a small follow-up slice.
