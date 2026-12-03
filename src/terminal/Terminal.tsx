import { useEffect, useMemo, useRef, useState } from 'react';
import { parseCommand } from '../commands/parseCommand.ts';
import { knownSlugs, pathToRoute, routeToPath, titleFor } from '../commands/routes.ts';
import type { Content } from '../content/types.ts';
import { Output } from './Output.tsx';
import { Prompt } from './Prompt.tsx';
import { historyDepth, markStart, pushPath } from './history.ts';
import { apply, forPath, startSession } from './session.ts';
import './terminal.css';

/** The shell: tab bar, the main terminal's scrollback, and the prompt (SPEC §3, §5, §12). */
export function Terminal({ content }: { content: Content }) {
  const known = useMemo(() => knownSlugs(content), [content]);
  const [session, setSession] = useState(() => startSession(window.location.pathname, known));
  const [path, setPath] = useState(() => window.location.pathname);

  useEffect(() => {
    document.title = titleFor(pathToRoute(path, known));
  }, [path, known]);

  // Browser back and forward run the command for the URL they land on.
  useEffect(() => {
    markStart();
    function onPopState() {
      const landed = window.location.pathname;
      const { input, command } = forPath(landed, known);
      setPath(landed);
      setSession((current) => apply(current, input, command, { canGoBack: true }));
    }
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [known]);

  function onRun(input: string) {
    const command = parseCommand(input, known);
    const canGoBack = historyDepth() > 0;
    if (command.kind === 'show') {
      const target = routeToPath(command.route);
      if (pushPath(target)) setPath(target);
    }
    // popstate then runs the command for the page it lands on.
    if (command.kind === 'back' && canGoBack) window.history.back();
    setSession((current) => apply(current, input, command, { canGoBack }));
  }
  const log = useRef<HTMLDivElement>(null);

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

  return (
    <div className="terminal">
      <nav className="tabbar" aria-label="Open tabs">
        <button type="button" className="tab" aria-current="page">
          1 home
        </button>
      </nav>
      <main className="main">
        <h1 className="visually-hidden">Web3nabled</h1>
        <div className="screen">
          <div className="scrollback" role="log" aria-live="polite" ref={log}>
            {session.entries.map((entry) => (
              <div className="entry" key={entry.id}>
                <p className="echo">
                  <span className="accent" aria-hidden="true">
                    &gt;
                  </span>{' '}
                  {entry.input}
                </p>
                <Output command={entry.command} content={content} />
              </div>
            ))}
          </div>
        </div>
        <Prompt onRun={onRun} />
      </main>
    </div>
  );
}
