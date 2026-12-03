import { useImperativeHandle, useState, type FormEvent, type KeyboardEvent, type Ref } from 'react';
import { emptyRecall, newer, older, remember } from './recall.ts';
import { useTypewriter } from './typing.ts';

/** Lets a tapped command type itself into the prompt and run (SPEC §6). */
export interface PromptHandle {
  /** Types `command` in, animated or not, then runs it. */
  type: (command: string, animate: boolean) => void;
}

/** The one prompt (SPEC §5). Its own state, so typing doesn't re-render the scrollback. */
export function Prompt({
  onRun,
  onComplete,
  inputRef,
  handle,
}: {
  onRun: (input: string) => void;
  /** Tab completion: returns the prompt's new text. */
  onComplete: (input: string) => string;
  inputRef?: Ref<HTMLInputElement>;
  handle?: Ref<PromptHandle>;
}) {
  const [input, setInput] = useState('');
  const [recall, setRecall] = useState(emptyRecall);

  /** Runs a command, typed or tapped, and remembers it for ↑. */
  function run(command: string) {
    setRecall((current) => remember(current, command));
    onRun(command);
    setInput('');
  }

  const typewriter = useTypewriter(setInput, run);
  const { type } = typewriter;
  useImperativeHandle(handle, () => ({ type }), [type]);

  function submit(event: FormEvent) {
    event.preventDefault();
    // Enter while a tapped command types itself runs that whole command, once.
    if (typewriter.finish()) return;
    run(input);
  }

  /** ↑ and ↓ walk the history; Tab completes (SPEC §5). */
  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    let next: { recall: typeof recall; text: string } | undefined;
    if (event.key === 'ArrowUp') next = older(recall, input);
    else if (event.key === 'ArrowDown') next = newer(recall, input);
    // Tab completes what has been typed. On an empty prompt it moves focus as
    // usual, so the prompt is never a keyboard trap (WCAG 2.1.2).
    else if (event.key === 'Tab' && !event.shiftKey && input.trim() !== '') {
      next = { recall, text: onComplete(input) };
    }
    if (!next) return;
    event.preventDefault();
    typewriter.cancel();
    setRecall(next.recall);
    setInput(next.text);
  }

  return (
    <form className="prompt" onSubmit={submit}>
      <label htmlFor="prompt-input" className="accent strong">
        <span aria-hidden="true">&gt;</span>
        <span className="visually-hidden">Command</span>
      </label>
      <span className="prompt-field">
        <input
          className={input === '' ? 'empty' : undefined}
          id="prompt-input"
          ref={inputRef}
          type="text"
          value={input}
          onKeyDown={onKeyDown}
          onChange={(event) => {
            typewriter.cancel();
            setInput(event.target.value);
          }}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
        />
        {/* The logo's >_: an accent underscore while the prompt is empty. */}
        {input === '' && (
          <span className="caret" aria-hidden="true">
            _
          </span>
        )}
      </span>
    </form>
  );
}
