# Slice 11: Tappable commands

Status: done
Branch: `slice/11-tappable-commands`
Issue: #14
PR: #42
Spec sections: §1, §6 (tappable commands), §12; `reference/html/*.html` (`.tap` buttons)

## Goal

The site works without a keyboard. Every command shown in output is a button. Tapping one types it into the prompt and runs it, so the visitor sees what they could have typed.

## Acceptance criteria

1. [x] The typing animation's timing is pure: one delay per character, the total under 300 ms, and no delays at all when motion is reduced or on a touch device. (unit: `src/terminal/typing.test.ts`)
2. [x] Commands shown in output are `<button>`s: the home command list, about's "next" row, the suggestion and `help` in the unknown-command message, project rows (which run `clients <client>/<project>`), and a project's client and service names. (component: `src/terminal/Terminal.test.tsx`)
3. [x] Activating one writes the full command into the prompt and runs it, exactly as if it had been typed. (component: `src/terminal/Terminal.test.tsx`)
4. [x] On a desktop with motion allowed, the command appears in the prompt character by character before it runs, all within 300 ms. Otherwise it runs at once. (component: `src/terminal/Terminal.test.tsx`)
5. [x] Command buttons look like the reference: no background or border, the text's own font, accent and bold. Home's command rows are at least 32 px tall and project rows at least 36 px. (e2e: `e2e/tappable.spec.ts`)
6. [x] In a real browser, tapping `about` on the home screen prints about and moves the URL, and tapping a project row on a service tab opens the project. (e2e: `e2e/tappable.spec.ts`)

## Out of scope

- The list screens' rows (slice 09b) and `help`'s table (slice 06b) become tappable when those slices build them.
- Prompt history, completion and focus rules (slice 12).
- 44 px tap targets on phones (slice 13).

## Design notes

- **`CommandButton`** reaches the prompt through `TapContext`. The prompt exposes `type(command)`, which writes the command in and runs it as if it had been typed.
- **Animation.** `useTypewriter` (`src/terminal/typing.ts`) uses one re-armed timer, at most 30 ms per character, staying under 300 ms in total. It animates only when `(hover: hover) and (pointer: fine)` matches and reduced motion doesn't, so there's none on touch or where the media query can't tell. Typing cancels it and keeps what the visitor typed. Enter runs the whole command once. Slice 12's history and completion can call the same `cancel`.
- **Focus and modality (after Copilot's review).** A command button reports how it was activated: keyboard (a click with no detail), touch (from `pointerdown`) or mouse. Only a keyboard tap whose button is replaced moves focus to the prompt, and touch taps never animate, even on touchscreen laptops. Typing reveals characters by elapsed time, so browsers' clamping of chained timers can't stretch a long command past 300 ms.
- **Accessible names.** Project rows are one button each, with visually hidden `, ` separators, so they read "1, Title, Client, 2024". An `aria-label` was tried first, but it failed axe's `label-content-name-mismatch` (WCAG 2.5.3), because the visible row number wasn't in the label.
- **Styling.** Buttons reset only font family, size and line height, not the `font` shorthand. The shorthand had cancelled the commands' bold, which only the browser test caught. Home's command buttons keep a 32 px minimum height as their tap target.
- **Tests.** Unit and component tests went red first. The tappable browser tests went red on the lost bold before the CSS fix. The fake-timer test clicks with `fireEvent`, because `user-event`'s own delays stall under fake timers.
- **Self-review.** `/code-review` found two real issues, both fixed test-first: focus was lost after a keyboard tap whose button was replaced, and Enter or typing during the animation ran a partial command. It also found nits, all fixed: run-together row names, empty fields in the details line, and an imperative handle rebuilt on every render. `/simplify` applied the `useTypewriter` hook, a single `typingStep`, `shouldAnimate` without an argument, a `joined` helper and less CSS duplication.

## How to verify locally

```
npm ci
npm run verify
npm run dev   # click about on the home screen; open services agile and click a project
```

## Deferred / follow-ups

- The list screens' rows (09b) and `help`'s table (06b) use `CommandButton` when those slices land.
- Tap targets of 44 px on phones (slice 13).
