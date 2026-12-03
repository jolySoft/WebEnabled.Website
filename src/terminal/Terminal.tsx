import { useEffect, useMemo, useRef, useState } from 'react';
import { knownSlugs } from '../commands/routes.ts';
import type { Content } from '../content/types.ts';
import { Output } from './Output.tsx';
import { Prompt } from './Prompt.tsx';
import { run, startSession } from './session.ts';
import './terminal.css';

/** The shell: tab bar, the main terminal's scrollback, and the prompt (SPEC §3, §5, §12). */
export function Terminal({ content }: { content: Content }) {
  const known = useMemo(() => knownSlugs(content), [content]);
  const [session, setSession] = useState(startSession);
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
        <Prompt onRun={(input) => setSession((current) => run(current, input, known))} />
      </main>
    </div>
  );
}
