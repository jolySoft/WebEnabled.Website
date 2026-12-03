import { useEffect, useImperativeHandle, useRef, useState, type FormEvent, type Ref } from 'react';
import { shouldAnimate, typingDelays } from './typing.ts';

/** Lets a tapped command type itself into the prompt and run (SPEC §6). */
export interface PromptHandle {
  type: (command: string) => void;
}

const media = () =>
  typeof window.matchMedia === 'function' ? (query: string) => window.matchMedia(query) : undefined;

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
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  // The latest onRun, for a typing animation that finishes after a re-render.
  const run = useRef(onRun);
  useEffect(() => {
    run.current = onRun;
  }, [onRun]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  useImperativeHandle(handle, () => ({
    type(command: string) {
      timers.current.forEach(clearTimeout);
      timers.current = [];
      const finish = () => {
        run.current(command);
        setInput('');
      };
      const delays = typingDelays(command, shouldAnimate(media()));
      if (delays.length === 0) return finish();
      let at = 0;
      delays.forEach((delay, i) => {
        at += delay;
        timers.current.push(setTimeout(() => setInput(command.slice(0, i + 1)), at));
      });
      // A beat on the whole command, still well inside 300 ms.
      timers.current.push(setTimeout(finish, at + 40));
    },
  }));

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
