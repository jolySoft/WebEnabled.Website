import { useState, type FormEvent } from 'react';

/** The one prompt (SPEC §5). Its own state, so typing doesn't re-render the scrollback. */
export function Prompt({ onRun }: { onRun: (input: string) => void }) {
  const [input, setInput] = useState('');

  function submit(event: FormEvent) {
    event.preventDefault();
    onRun(input);
    setInput('');
  }

  return (
    <form className="prompt" onSubmit={submit}>
      <label htmlFor="prompt-input" className="accent strong">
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
  );
}
