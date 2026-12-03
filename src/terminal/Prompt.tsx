import { useState, type FormEvent, type Ref } from 'react';

/** The one prompt (SPEC §5). Its own state, so typing doesn't re-render the scrollback. */
export function Prompt({
  onRun,
  inputRef,
}: {
  onRun: (input: string) => void;
  inputRef?: Ref<HTMLInputElement>;
}) {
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
        ref={inputRef}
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
