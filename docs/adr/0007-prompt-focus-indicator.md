# ADR 0007: The prompt's caret is its focus indicator

Status: accepted
Date: 2026-12-04

## Context

SPEC §12 says focus is always visible as a 2 px accent outline with a 2 px offset. Browsers treat a focused text input as focus-visible however it got focus, and on desktop the prompt has focus from load (§5). So the prompt always had an orange box around it. The owner asked for it to go (#49): the prompt should look like a terminal prompt.

WCAG 2.4.7 needs focus to be visible, not drawn as an outline. The prompt already has its own indicator: the logo's accent `_` blinks in an empty prompt only while it has focus, and once text is typed the accent text caret shows. Both disappear when focus leaves (tested since slice 12).

## Decision

- The prompt input has no visible outline when focused. Its accent caret, shown only while it has focus, is its focus indicator.
- Selected text in the prompt is in inverse video (accent background), so focus stays plain when the caret is hidden by a selection, as after tabbing into a prompt holding text.
- The outline is transparent rather than removed, so forced-colors modes (Windows High Contrast) still paint a ring.
- Every other control keeps the SPEC §12 ring.

## Consequences

- The prompt looks like a terminal prompt, as in the references.
- Under reduced motion the `_` still shows while focused; it just doesn't blink.
- The exception is the prompt alone; a new text input would need its own decision.
- SPEC §12 names the exception and points here.
