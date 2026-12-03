import { createContext, useContext, useRef, type ReactNode } from 'react';

/** How a command button was activated: it decides animation and focus. */
export type Via = 'keyboard' | 'mouse' | 'touch';

/** Types a command into the prompt and runs it; provided by the terminal. */
export const TapContext = createContext<(command: string, via: Via) => void>(() => {});

/** A command shown in output: tapping it types it and runs it (SPEC §6). */
export function CommandButton({
  command,
  className = 'command',
  children,
}: {
  command: string;
  className?: string;
  children?: ReactNode;
}) {
  const tap = useContext(TapContext);
  const pointer = useRef<string>('mouse');
  return (
    <button
      type="button"
      className={className}
      onPointerDown={(event) => {
        pointer.current = event.pointerType;
      }}
      onClick={(event) => {
        // A click with no detail came from the keyboard (Enter or Space).
        const via: Via =
          event.detail === 0 ? 'keyboard' : pointer.current === 'touch' ? 'touch' : 'mouse';
        tap(command, via);
      }}
    >
      {children ?? command}
    </button>
  );
}
