# Slice 15: Done-means audit

Status: in progress
Branch: `slice/15-done-audit`
Issue: #18
PR: #
Spec sections: §4 (commands, `back`), §14 (definition of done)

## Goal

The SPEC §14 definition of done is checked end to end, every route on both form factors, and the gaps the owner found in review are closed: going back no longer repeats screens, and natural ways of typing a command work.

## Owner's review findings (issue #18)

- "No Service commands typed work, clicking works." Reproduced: `services agile` works, but `service agile` and bare `agile`, the natural things to type after the list, are unknown commands, and `agile` gets no suggestion.
- "Going back repeats the service block on the home page." Reproduced: going back from a tab to `/services` (browser back or `back`) prints the services list again in the main terminal.

## Acceptance criteria

1. [ ] Going back or forward to a screen that is already in the main terminal brings that entry into view instead of printing it again. A screen that isn't there (after `clear`) is printed as before. (unit: `src/terminal/session.test.ts`; component: `src/terminal/Terminal.test.tsx`)
2. [ ] Typed `back` behaves exactly like the browser's back button: it is not echoed, so the two agree (§14). With nothing to go back to it still says so. (component: `src/terminal/Terminal.test.tsx`)
3. [ ] `service <name>` and `client <client>[/<project>]` run as `services` and `clients`. A bare service, client or article name suggests its full command, such as "Did you mean services agile?". (unit: `src/commands/parseCommand.test.ts`)
4. [ ] A browser test walks every route generated from the content, on desktop and phone: typing its command shows it with its URL, browser back through all of them keeps the URL and the screen in agreement without repeats, and loading each URL shows it. (e2e: `e2e/audit.spec.ts`)
5. [ ] The §14 list is mapped to the tests that prove each item, with any gap raised as a ticket. (this doc, "§14 coverage")

## Out of scope

- The prompt's focus box (#49), the page scroll under the prompt (#50), prerendered output for every route (#51), content trust (#52).
- WebKit (Safari) in the browser tests: raised as its own ticket.

## §14 coverage

## Design notes

## How to verify locally

```
npm ci
npm run verify
npm run dev   # services, tap agile, press browser back: no second services list. Type service agile, then agile
```

## Deferred / follow-ups
