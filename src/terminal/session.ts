import { parseCommand } from '../commands/parseCommand.ts';
import type { Command, Known } from '../commands/types.ts';

/** A command that prints something; Output decides what. */
export type Printed = Exclude<Command, { kind: 'empty' }> | { kind: 'no-history' };

/** One command in the scrollback: what was typed and what it parsed to. */
export interface Entry {
  id: number;
  input: string;
  command: Printed;
}

export interface Session {
  entries: Entry[];
  nextId: number;
}

/** A fresh session behaves as if `home` had just been typed (SPEC §4). */
export function startSession(): Session {
  const home: Printed = { kind: 'show', route: { screen: 'home' } };
  return { entries: [{ id: 0, input: 'home', command: home }], nextId: 1 };
}

/** Runs one line of input against the session, returning the new session. */
export function run(session: Session, input: string, known: Known): Session {
  const command = parseCommand(input, known);
  if (command.kind === 'empty') return session;
  if (command.kind === 'clear') return { ...session, entries: [] };

  const entry: Entry = { id: session.nextId, input: input.trim(), command };
  return { entries: [...session.entries, entry], nextId: session.nextId + 1 };
}

export function forPath(_path: string, _known: Known): { input: string; command: Printed } {
  return { input: '', command: { kind: 'no-history' } };
}

export function apply(
  session: Session,
  _input: string,
  _command: Command,
  _options: { canGoBack: boolean },
): Session {
  return session;
}
