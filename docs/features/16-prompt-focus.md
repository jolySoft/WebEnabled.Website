# Slice 16: Prompt without the focus box

Status: in progress
Branch: `slice/16-prompt-focus`
Issue: #49
PR: #
Spec sections: §5 (the prompt), §12 (focus is always visible)

## Goal

The command prompt no longer has an orange box around it when focused. It looks like a terminal prompt, and the accent caret shows where you type.

## Acceptance criteria

1. [ ] The focused prompt has no outline, on desktop and on the phone. (e2e: `e2e/prompt.spec.ts`, `e2e/phone.spec.ts`)
2. [ ] Focus on the prompt is still visible (SPEC §12, WCAG 2.4.7): the blinking accent `_` while it is empty and the accent caret while typing, shown only while it has focus. (e2e: `e2e/prompt.spec.ts`, existing tests)
3. [ ] Every other control keeps the 2 px accent focus ring. (e2e: `e2e/styles.spec.ts`, existing test)
4. [ ] The decision is recorded: the prompt's caret is its focus indicator. (this doc, ADR 0007)

## Out of scope

Other visual changes to the prompt.

## Design notes

## How to verify locally

```
npm ci
npm run verify
npm run dev   # the prompt has no orange box; Tab to a command and it has the ring
```

## Deferred / follow-ups
