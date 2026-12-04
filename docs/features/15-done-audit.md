# Slice 15: Done-means audit

Status: in review
Branch: `slice/15-done-audit`
Issue: #18
PR: #54
Spec sections: §4 (commands, `back`), §14 (definition of done)

## Goal

The SPEC §14 definition of done is checked end to end, every route on both form factors, and the gaps the owner found in review are closed: going back no longer repeats screens, and natural ways of typing a command work.

## Owner's review findings (issue #18)

- "No Service commands typed work, clicking works." Reproduced: `services agile` works, but `service agile` and bare `agile`, the natural things to type after the list, are unknown commands, and `agile` gets no suggestion.
- "Going back repeats the service block on the home page." Reproduced: going back from a tab to `/services` (browser back or `back`) prints the services list again in the main terminal.
- "Site feels buggy." The audit walk found the page-scroll bug from #50 behind several symptoms: the page grew to 2,112 px in a 900 px window after three lists, leaving a blank area under the prompt, and going back scrolled the page instead of the terminal. Fixed here and #50 closed with this slice.

## Acceptance criteria

1. [x] Going back or forward to a screen that is already in the main terminal brings that entry into view instead of printing it again. A screen that isn't there (after `clear`) is printed as before. (unit: `src/terminal/session.test.ts`; component: `src/terminal/Terminal.test.tsx`)
2. [x] Typed `back` behaves exactly like the browser's back button: it is not echoed, so the two agree (§14). With nothing to go back to it still says so. (component: `src/terminal/Terminal.test.tsx`)
3. [x] `service <name>` and `client <client>[/<project>]` run as `services` and `clients`. A bare service, client or article name suggests its full command, such as "Did you mean services agile?". (unit: `src/commands/parseCommand.test.ts`)
4. [x] A browser test walks every route generated from the content, on desktop and phone: typing its command shows it with its URL, browser back through all of them keeps the URL and the screen in agreement without repeats, and loading each URL shows it. (e2e: `e2e/audit.spec.ts`)
5. [x] The page itself never scrolls: after long output it is no taller than the window and the prompt stays at the bottom, on desktop and phone (#50). (e2e: `e2e/audit.spec.ts`)
6. [x] The §14 list is mapped to the tests that prove each item, with any gap raised as a ticket. (this doc, "§14 coverage")

## Out of scope

- The prompt's focus box (#49), prerendered output for every route (#51), content trust (#52).
- WebKit (Safari) in the browser tests: raised as its own ticket.

## §14 coverage

| SPEC §14 | Proved by |
|---|---|
| Every route by typing | `e2e/audit.spec.ts` (every generated route, desktop and phone) |
| Every route by tapping | `e2e/tappable.spec.ts`, `e2e/lists.spec.ts` (list rows), component tests for every kind of tappable command (home list, next row, list rows, project rows, details, suggestions, help) |
| Every route by URL | `e2e/audit.spec.ts` (every generated route); with JavaScript off, a sample in `e2e/prerender.spec.ts`, every route in #51 |
| Back button, `back` and tabs agree | `e2e/audit.spec.ts` (back through every route), `e2e/history.spec.ts`, `e2e/tabs.spec.ts`, component tests in `Terminal.test.tsx` |
| Keyboard alone | `e2e/prompt.spec.ts` (typing, history, Tab completion), `e2e/styles.spec.ts` (focus ring), component tests for keyboard taps and focus |
| Touch alone | `e2e/phone.spec.ts` (tap targets, tab list), `e2e/audit.spec.ts` on the touch phone project; **gap:** Safari (WebKit) untested, raised as #53 |
| 390 px and 1440 px | the phone project at 390 × 844; the desktop project now at 1440 × 900 (it ran at Playwright's default 1280 × 720) |
| Prerendered content | `e2e/prerender.spec.ts` (sample); every route in #51 |
| Content-only changes | the loader tests, and browser tests that read `design_assets/content/` rather than naming content |

## Design notes

- **Going back revisits, it doesn't reprint.** Each URL the site pushes records the id of the scrollback entry it showed (`history.state.entry`, beside `depth`). Landing on a main-terminal URL brings that exact entry back into view and announces it, whatever it was (a screen, `help`, an error). The main terminal's entry on screen is tracked as `current` and recorded on every push and replace, including tab switches and printing the same screen again. Ids carry a per-page-load `visit` token; an id from before a reload is ignored, and the latest entry showing the URL is used instead. If the recorded entry was cleared, the screen is printed again, rather than jumping to another copy elsewhere in the scrollback. Tab URLs open or focus their tab as before.
- **Typed `back` is the browser's back.** It is no longer echoed, so typing it and pressing the button do the same thing (§14). With nothing behind it, it still says "back: nothing to go back to." On a history entry the site didn't push (a `#hash`), it can now appear to do nothing; the site never creates those.
- **Forgiving commands.** `service` and `client` are read as `services` and `clients`. The echo keeps what was typed, as everywhere. A bare name suggests its full command, unless more than one list has that name.
- **The page never scrolls.** Visually hidden text is `position: absolute`, and had no positioned ancestor, so it sat relative to the page, far below a long scrollback. The page grew and scrolled: the blank area under the prompt (#50), and `scrollIntoView` moving the page instead of the terminal. `.screen` is now its positioning parent.
- **Tests.** Unit and component tests went red first. The audit walk was written as a probe against production first, then kept as a browser test. Its in-view check went red on the page-scroll bug before the CSS fix, and so did the page-height check.
- **Self-review.** `/code-review` found two important issues. Going back could land on a later copy of a screen: fixed test-first with the entry id. Typed `back` could appear to do nothing: accepted, see above. Nits fixed: unknown URLs reprinted on back, ambiguous bare names, the walk not checking the right entry was in view, and duplicated test helpers. Kept: a tab's echo shows the typed `service agile`, as the main terminal does. `/simplify` applied one scroll target, shared spies and helpers, and `expectScreen`.

## How to verify locally

```
npm ci
npm run verify
npm run dev   # services, tap agile, press browser back: no second services list. Type service agile, then agile
```

## Deferred / follow-ups

- WebKit (Safari) in the browser tests: #53.
- Prerendered output for every route, with JavaScript off: #51.
