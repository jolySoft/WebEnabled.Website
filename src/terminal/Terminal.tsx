import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { knownSlugs } from '../commands/routes.ts';
import type { Content } from '../content/types.ts';
import { Output } from './Output.tsx';
import { run, startSession } from './session.ts';
import './terminal.css';

/** The shell: tab bar, the main terminal's scrollback, and the prompt (SPEC §3, §5, §12). */
export function Terminal({ content }: { content: Content }) {
  const known = useMemo(() => knownSlugs(content), [content]);
  const [session, setSession] = useState(startSession);
  const [input, setInput] = useState('');
  const log = useRef<HTMLDivElement>(null);

  // Keep the newest output in view, as a terminal does.
  useEffect(() => {
    log.current?.lastElementChild?.scrollIntoView?.({ block: 'end' });
  }, [session]);

  function submit(event: FormEvent) {
    event.preventDefault();
    setSession((current) => run(current, input, known));
    setInput('');
  }

  return (
    <div className="terminal">
      <h1 className="visually-hidden">Web3nabled</h1>
      <nav className="tabbar" aria-label="Open tabs">
        <button type="button" className="tab" aria-current="page">
          1 home
        </button>
      </nav>
      <main className="screen">
        <div className="scrollback" role="log" aria-live="polite" ref={log}>
          {session.entries.map((entry) => (
            <div className="entry" key={entry.id}>
              <p className="echo">
                <span className="accent" aria-hidden="true">
                  &gt;
                </span>{' '}
                {entry.input}
              </p>
              <Output output={entry.output} content={content} />
            </div>
          ))}
        </div>
      </main>
      <form className="prompt" onSubmit={submit}>
        <label htmlFor="prompt-input">
          <span aria-hidden="true">&gt;</span>
          <span className="visually-hidden">Command</span>
        </label>
        <input
          id="prompt-input"
          type="text"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
        />
      </form>
    </div>
  );
}
