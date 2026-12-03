import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { parseCommand } from '../commands/parseCommand.ts';
import { knownSlugs, routeToPath } from '../commands/routes.ts';
import type { Command } from '../commands/types.ts';
import type { Content } from '../content/types.ts';
import { Output } from './Output.tsx';
import { Prompt } from './Prompt.tsx';
import { useUrl } from './history.ts';
import { apply, forPath, startSession, type Printed } from './session.ts';
import './terminal.css';

/** The shell: tab bar, the main terminal's scrollback, and the prompt (SPEC §3, §5, §12). */
export function Terminal({ content }: { content: Content }) {
  const known = useMemo(() => knownSlugs(content), [content]);
  const [session, setSession] = useState(() => startSession(window.location.pathname, known));
  const log = useRef<HTMLDivElement>(null);

  // Browser back and forward run the command for the URL they land on.
  const onLand = useCallback(
    (path: string) => {
      const { input, command } = forPath(path, known);
      setSession((current) => apply(current, input, command));
    },
    [known],
  );
  const { navigate, canGoBack } = useUrl(known, onLand);

  function onRun(input: string) {
    const command = parseCommand(input, known);
    if (command.kind === 'show') navigate(routeToPath(command.route));
    let printed: Command | Printed = command;
    if (command.kind === 'back') {
      // popstate then runs the command for the page it lands on.
      if (canGoBack()) window.history.back();
      else printed = { kind: 'no-history' };
    }
    setSession((current) => apply(current, input, printed));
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
