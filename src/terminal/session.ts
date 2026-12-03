import { parseCommand } from '../commands/parseCommand.ts';
import type { Known } from '../commands/types.ts';

/** What one command printed. */
export type Output =
  | { kind: 'home' }
  | { kind: 'unknown'; input: string; suggestion: string | undefined }
  | { kind: 'unavailable'; command: string };

/** One command in the scrollback: its echo and its output. */
export interface Entry {
  id: number;
  input: string;
  output: Output;
}

export interface Session {
  entries: Entry[];
  nextId: number;
}

/** A fresh session behaves as if `home` had just been typed (SPEC §4). */
export function startSession(): Session {
  return { entries: [{ id: 0, input: 'home', output: { kind: 'home' } }], nextId: 1 };
}

/** Runs one line of input against the session, returning the new session. */
export function run(session: Session, input: string, known: Known): Session {
  const command = parseCommand(input, known);
  if (command.kind === 'empty') return session;
  if (command.kind === 'clear') return { ...session, entries: [] };

  const output: Output =
    command.kind === 'show' && command.route.screen === 'home'
      ? { kind: 'home' }
      : command.kind === 'unknown'
        ? command
        : // Parsed, but its screen arrives in a later slice.
          { kind: 'unavailable', command: input.trim().replace(/\s+/g, ' ').toLowerCase() };

  const entry: Entry = { id: session.nextId, input: input.trim(), output };
  return { entries: [...session.entries, entry], nextId: session.nextId + 1 };
}
