import { useImperativeHandle, useState, type FormEvent, type Ref } from 'react';
import { useTypewriter } from './typing.ts';

/** Lets a tapped command type itself into the prompt and run (SPEC §6). */
export interface PromptHandle {
  /** Types `command` in, animated or not, then runs it. */
  type: (command: string, animate: boolean) => void;
}

/** The one prompt (SPEC §5). Its own state, so typing doesn't re-render the scrollback. */
export function Prompt({
  onRun,
  inputRef,
  handle,
}: {
  onRun: (input: string) => void;
  inputRef?: Ref<HTMLInputElement>;
  handle?: Ref<PromptHandle>;
}) {
  const [input, setInput] = useState('');
  const typewriter = useTypewriter(setInput, (command) => {
    onRun(command);
    setInput('');
  });
  const { type } = typewriter;
  useImperativeHandle(handle, () => ({ type }), [type]);

  function submit(event: FormEvent) {
    event.preventDefault();
    // Enter while a tapped command types itself runs that whole command, once.
    if (typewriter.finish()) return;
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
        onChange={(event) => {
          typewriter.cancel();
          setInput(event.target.value);
        }}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
      />
    </form>
  );
}
