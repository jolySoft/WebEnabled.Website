import { parseCommand } from '../commands/parseCommand.ts';
import {
  canonicalPath,
  pathToRoute,
  placement,
  routeToCommand,
  routeToPath,
} from '../commands/routes.ts';
import type { Command, Known } from '../commands/types.ts';
import { apply, revisit, startSession, type Printed, type Session } from './session.ts';
import {
  activePath,
  closeTab,
  focusTab,
  openTab,
  showMain,
  startTabs,
  tabFor,
  type TabState,
} from './tabs.ts';

/** Everything the terminal shows: the main scrollback and the tabs (SPEC §3). */
export interface Shell {
  session: Session;
  view: TabState;
}

/** What the URL should do after a step (SPEC §4): commands push, switching tabs replaces. */
export type UrlChange =
  /** `entry` is the scrollback entry the URL shows, for coming back to it. */
  | { kind: 'push'; path: string; entry?: number }
  | { kind: 'replace'; path: string; entry?: number }
  | { kind: 'back' }
  | undefined;

export interface Step {
  shell: Shell;
  url: UrlChange;
}

/** A visit starting at `path`: a tab URL opens its tab over the home screen. */
export function startShell(path: string, known: Known): Shell {
  const canonical = canonicalPath(path, known);
  const route = pathToRoute(canonical, known);
  if (route && placement(route) === 'tab') {
    const view = openTab(startTabs('/'), tabFor(route, routeToCommand(route)));
    return { session: startSession('/', known), view };
  }
  return { session: startSession(canonical, known), view: startTabs(canonical) };
}

/**
 * Browser back or forward landed on `path`: open its tab, or show it in tab 1,
 * bringing back its earlier entry rather than printing it again.
 */
export function land(shell: Shell, path: string, known: Known, entry?: number): Shell {
  const route = pathToRoute(path, known);
  if (route && placement(route) === 'tab') {
    return { ...shell, view: openTab(shell.view, tabFor(route, routeToCommand(route))) };
  }
  return { session: revisit(shell.session, path, known, entry), view: showMain(shell.view, path) };
}

/** Runs typed input. `canGoBack` says whether this visit has history behind it. */
export function runCommand(shell: Shell, input: string, known: Known, canGoBack: boolean): Step {
  const command = parseCommand(input, known);
  switch (command.kind) {
    case 'empty':
      return { shell, url: undefined };
    case 'show': {
      const path = routeToPath(command.route);
      if (placement(command.route) === 'main') return print(shell, input, command, path);
      const view = openTab(shell.view, tabFor(command.route, input.trim()));
      return { shell: { ...shell, view }, url: { kind: 'push', path } };
    }
    case 'tab':
      return (
        focusTabNumber(shell, command.n) ??
        print(shell, input, { kind: 'no-such-tab', n: command.n })
      );
    case 'close':
      // Does nothing on tab 1 (SPEC §4).
      return closeTabNumber(shell, shell.view.active);
    case 'back': {
      if (!canGoBack) return print(shell, input, { kind: 'no-history' });
      // Exactly the browser's back (SPEC §14): not echoed, the landing follows on popstate.
      return { shell, url: { kind: 'back' } };
    }
    default:
      return print(shell, input, command);
  }
}

/** Focuses tab `n`, or returns undefined when there is no such tab. */
export function focusTabNumber(shell: Shell, n: number): Step | undefined {
  const view = focusTab(shell.view, n);
  return view && switchTo(shell, view);
}

/** Closes tab `n`; nothing happens for tab 1. */
export function closeTabNumber(shell: Shell, n: number): Step {
  const view = closeTab(shell.view, n);
  return view === shell.view ? { shell, url: undefined } : switchTo(shell, view);
}

/** Tab completion found several commands: list them in the main terminal (SPEC §5). */
export function listCandidates(shell: Shell, input: string, list: string[]): Step {
  return print(shell, input, { kind: 'candidates', list });
}

/** Switching tabs replaces the URL with the new active tab's (SPEC §4). */
function switchTo(shell: Shell, view: TabState): Step {
  return { shell: { ...shell, view }, url: replaceUrl(shell.session, view) };
}

/** The URL of the active tab, recording the main terminal's entry on screen on tab 1. */
function replaceUrl(session: Session, view: TabState): UrlChange {
  const path = activePath(view);
  return view.active === 1 && session.current !== undefined
    ? { kind: 'replace', path, entry: session.current }
    : { kind: 'replace', path };
}

/** Prints in the main terminal, switching to tab 1 first (SPEC §3). */
function print(shell: Shell, input: string, printed: Command | Printed, path?: string): Step {
  const view = showMain(shell.view, path ?? shell.view.mainPath);
  const session = apply(shell.session, input, printed);
  const entry = session.current;
  return {
    shell: { session, view },
    url: path
      ? { kind: 'push', path, ...(entry !== undefined && { entry }) }
      : replaceUrl(session, view),
  };
}
