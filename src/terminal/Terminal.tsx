import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { parseCommand } from '../commands/parseCommand.ts';
import {
  canonicalPath,
  knownSlugs,
  pathToRoute,
  placement,
  routeToCommand,
  routeToPath,
} from '../commands/routes.ts';
import type { Command, Known } from '../commands/types.ts';
import type { Content } from '../content/types.ts';
import { Echo } from './Echo.tsx';
import { Output } from './Output.tsx';
import { Prompt } from './Prompt.tsx';
import { useUrl } from './history.ts';
import { apply, forPath, startSession, type Printed } from './session.ts';
import { TabBar } from './TabBar.tsx';
import {
  activePath,
  closeActive,
  closeTab,
  focusTab,
  openTab,
  showMain,
  startTabs,
  tabFor,
  type TabState,
} from './tabs.ts';
import './terminal.css';

/** The shell: tab bar, the main terminal's scrollback, and the prompt (SPEC §3, §5, §12). */
export function Terminal({ content }: { content: Content }) {
  const known = useMemo(() => knownSlugs(content), [content]);
  const [start] = useState(() => startAt(window.location.pathname, known));
  const [session, setSession] = useState(start.session);
  const [view, setView] = useState(start.view);
  const log = useRef<HTMLDivElement>(null);

  // Browser back and forward land on a URL: a tab URL opens or focuses its tab,
  // anything else prints in the main terminal.
  const onLand = useCallback(
    (path: string) => {
      const route = pathToRoute(path, known);
      if (route && placement(route) === 'tab') {
        setView((current) => openTab(current, tabFor(route, routeToCommand(route))));
        return;
      }
      const { input, command } = forPath(path, known);
      setSession((current) => apply(current, input, command));
      setView((current) => showMain(current, path));
    },
    [known],
  );
  const { navigate, replace, canGoBack } = useUrl(known, onLand);

  /** Switches tabs, replacing the URL with the new active tab's (SPEC §4). */
  function focus(next: TabState) {
    setView(next);
    replace(activePath(next));
  }

  /** Prints in the main terminal, switching to tab 1 first (SPEC §3). */
  function print(input: string, printed: Command | Printed, path?: string) {
    setSession((current) => apply(current, input, printed));
    const next = showMain(view, path ?? view.mainPath);
    setView(next);
    if (path) navigate(path);
    else replace(next.mainPath);
  }

  function onRun(input: string) {
    const command = parseCommand(input, known);
    switch (command.kind) {
      case 'empty':
        return;
      case 'show': {
        const path = routeToPath(command.route);
        if (placement(command.route) === 'main') return print(input, command, path);
        setView(openTab(view, tabFor(command.route, input.trim())));
        return navigate(path);
      }
      case 'tab': {
        const next = focusTab(view, command.n);
        return next ? focus(next) : print(input, { kind: 'no-such-tab', n: command.n });
      }
      case 'close':
        // Does nothing on tab 1 (SPEC §4).
        return view.active > 1 ? focus(closeActive(view)) : undefined;
      case 'back':
        if (!canGoBack()) return print(input, { kind: 'no-history' });
        // popstate then shows the screen it lands on.
        setSession((current) => apply(current, input, command));
        return window.history.back();
      default:
        return print(input, command);
    }
  }

  // Bring each new entry into view from its echo, as a terminal does. Not on
  // first load, which already starts at the top.
  const lastShown = useRef(session.entries.at(-1)?.id);
  useEffect(() => {
    const last = session.entries.at(-1)?.id;
    if (last !== undefined && last !== lastShown.current) {
      log.current?.lastElementChild?.scrollIntoView?.({ block: 'start' });
    }
    lastShown.current = last;
  }, [session]);

  const tab = view.active > 1 ? view.tabs[view.active - 2] : undefined;

  return (
    <div className="terminal">
      <TabBar
        state={view}
        onFocus={(n) => focus(focusTab(view, n) ?? view)}
        onClose={(n) => focus(closeTab(view, n))}
      />
      <main className="main">
        <h1 className="visually-hidden">Web3nabled</h1>
        {/* Focusable, so the keyboard can scroll it when nothing inside takes focus
            (axe: scrollable-region-focusable, WCAG 2.1.1). */}
        {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
        <div className="screen" tabIndex={0}>
          <div className="scrollback" role="log" aria-live="polite" ref={log} hidden={!!tab}>
            {session.entries.map((entry) => (
              <div className="entry" key={entry.id}>
                <Echo input={entry.input} />
                <Output command={entry.command} content={content} />
              </div>
            ))}
          </div>
          {tab && (
            <section className="entry" aria-label={`tab ${view.active}, ${tab.label}`}>
              <Echo input={tab.input} />
              <Output command={tab.command} content={content} />
            </section>
          )}
        </div>
        <Prompt onRun={onRun} />
      </main>
    </div>
  );
}

/** The session and tabs a visit starts with: a tab URL opens its tab over home (SPEC §4). */
function startAt(path: string, known: Known) {
  const route = pathToRoute(canonicalPath(path, known), known);
  if (route && placement(route) === 'tab') {
    return {
      session: startSession('/', known),
      view: openTab(startTabs('/'), tabFor(route, routeToCommand(route))),
    };
  }
  return { session: startSession(path, known), view: startTabs(canonicalPath(path, known)) };
}
