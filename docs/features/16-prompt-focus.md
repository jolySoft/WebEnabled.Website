# Slice 16: Prompt without the focus box

Status: in review
Branch: `slice/16-prompt-focus`
Issue: #49
PR: #57
Spec sections: §5 (the prompt), §12 (focus is always visible)

## Goal

The command prompt no longer has an orange box around it when focused. It looks like a terminal prompt, and the accent caret shows where you type.

## Acceptance criteria

1. [x] The focused prompt has no visible outline, on desktop and on the phone; the outline is transparent, so forced-colors modes still paint it. (e2e: `e2e/prompt.spec.ts`, `e2e/phone.spec.ts`)
2. [x] Focus on the prompt is still visible (SPEC §12, WCAG 2.4.7): the blinking accent `_` while it is empty, the accent caret while typing, and selected text in inverse video, all only while it has focus. (e2e: `e2e/prompt.spec.ts`)
3. [x] Every other control keeps the 2 px accent focus ring, checked on a real control reached with Shift+Tab. (e2e: `e2e/styles.spec.ts`, `e2e/prompt.spec.ts`)
4. [x] The decision is recorded: the prompt's caret is its focus indicator. (ADR 0007, and a sentence in SPEC §12)

## Out of scope

Other visual changes to the prompt.

## Design notes

- **Why the box was always there.** Browsers treat a focused text input as focus-visible however it got focus, and on desktop the prompt is focused from load, so the global `:focus-visible` ring drew a permanent box.
- **The caret is the indicator** (ADR 0007). The accent `_` shows in an empty prompt only while it has focus, blinking unless motion is reduced, and the accent text caret shows once something is typed. Both were already tested to disappear when focus leaves. That meets WCAG 2.4.7 without an outline.
- **Scope.** Only `.prompt input:focus-visible` loses the outline; tabs, command buttons, links and close controls keep the ring (the existing focus-ring browser test).
- **Selected text.** A selection hides the text caret, and tabbing into a prompt that holds text selects it all. So the prompt's selection is in inverse video (accent background), the design's one emphasis treatment, and focus stays plain then too.
- **Forced colors.** The outline is `transparent`, not `none`: invisible normally, but Windows High Contrast paints it.
- **Spec.** SPEC §12 now names the prompt as its one exception, pointing to ADR 0007, so the spec and the code agree.
- **Self-review.** `/code-review` found one important issue, fixed test-first: a selection left a focused prompt with no visible cue. Nits fixed: forced colors, the keyboard test not proving focus left, the spec disagreeing, and the ring checked only on a probe button. The code change is a few CSS lines, so the cleanup pass was done by hand.
- **Tests.** The desktop and phone browser tests went red on the outline before the CSS change. The desktop one checks both focus from load and focus from the keyboard.

## How to verify locally

```
npm ci
npm run verify
npm run dev   # the prompt has no orange box; Tab to a command and it has the ring
```

## Deferred / follow-ups
