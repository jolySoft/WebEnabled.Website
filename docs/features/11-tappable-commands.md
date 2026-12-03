# Slice 11: Tappable commands

Status: in progress
Branch: `slice/11-tappable-commands`
Issue: #14
PR: #
Spec sections: §1, §6 (tappable commands), §12; `reference/html/*.html` (`.tap` buttons)

## Goal

The site works without a keyboard. Every command shown in output is a button. Tapping one types it into the prompt and runs it, so the visitor sees what they could have typed.

## Acceptance criteria

1. [ ] The typing animation's timing is pure: one delay per character, the total under 300 ms, and no delays at all when motion is reduced or on a touch device. (unit: `src/terminal/typing.test.ts`)
2. [ ] Commands shown in output are `<button>`s: the home command list, about's "next" row, the suggestion and `help` in the unknown-command message, project rows (which run `clients <client>/<project>`), and a project's client and service names. (component: `src/terminal/Terminal.test.tsx`)
3. [ ] Activating one writes the full command into the prompt and runs it, exactly as if it had been typed. (component: `src/terminal/Terminal.test.tsx`)
4. [ ] On a desktop with motion allowed, the command appears in the prompt character by character before it runs, all within 300 ms. Otherwise it runs at once. (component: `src/terminal/Terminal.test.tsx`)
5. [ ] Command buttons look like the reference: no background or border, the text's own font, accent and bold. Home's command rows are at least 32 px tall and project rows at least 36 px. (e2e: `e2e/tappable.spec.ts`)
6. [ ] In a real browser, tapping `about` on the home screen prints about and moves the URL, and tapping a project row on a service tab opens the project. (e2e: `e2e/tappable.spec.ts`)

## Out of scope

- The list screens' rows (slice 09b) and `help`'s table (slice 06b) become tappable when those slices build them.
- Prompt history, completion and focus rules (slice 12).
- 44 px tap targets on phones (slice 13).

## Design notes

## How to verify locally

```
npm ci
npm run verify
npm run dev   # click about on the home screen; open services agile and click a project
```

## Deferred / follow-ups
