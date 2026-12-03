# Slice 12: Prompt keyboard

Status: in progress
Branch: `slice/12-prompt-keyboard`
Issue: #15
PR: #
Spec sections: §5 (the prompt)

## Goal

The prompt behaves like a terminal's. ↑ and ↓ walk back and forth through this visit's commands, Tab completes commands and their arguments, focus stays in the prompt on desktop, and the caret is the accent `_` of the logo.

## Acceptance criteria

1. [ ] History: each command run is remembered. ↑ recalls older ones and ↓ newer ones, and going past the newest gives back what was being typed. Repeats of the last command and blank input are not added. (unit: `src/terminal/recall.test.ts`)
2. [ ] Completion: Tab completes the command name, then its argument from the known service, client, project and article slugs (`clients acme/` then a project). A single match completes in full; several complete to their common prefix and list the candidates. (unit: `src/terminal/complete.test.ts`)
3. [ ] In the prompt: ↑ and ↓ recall history, and Tab completes in place. When several match, the candidates are printed in the main terminal as tappable commands, and Tab never moves focus out of the prompt. (component: `src/terminal/Terminal.test.tsx`)
4. [ ] Focus: on desktop the prompt is focused on load and after a command runs, including a mouse tap. On touch devices the prompt is not focused on load, so the keyboard doesn't cover the content. (component: `src/terminal/Terminal.test.tsx`)
5. [ ] The caret is accent coloured. An empty prompt shows a blinking accent `_` that stops blinking under `prefers-reduced-motion`. (e2e: `e2e/prompt.spec.ts`)
6. [ ] In a real browser, history and completion work from the keyboard, and the axe scan stays clean. (e2e: `e2e/prompt.spec.ts`)

## Out of scope

- The phone layout (slice 13).
- `help` (slice 06b): until then `help` completes but prints "not available yet".

## Design notes

## How to verify locally

```
npm ci
npm run verify
npm run dev   # type ab, press Tab; run about, press Up; type clients and press Tab twice
```

## Deferred / follow-ups
