import { createContext, useContext, type ReactNode } from 'react';

/** Types a command into the prompt and runs it; provided by the terminal. */
export const TapContext = createContext<(command: string) => void>(() => {});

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
  return (
    <button type="button" className={className} onClick={() => tap(command)}>
      {children ?? command}
    </button>
  );
}
