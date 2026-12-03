import { parseCommand } from '../commands/parseCommand.ts';
import { pathToCommand, routeToCommand } from '../commands/routes.ts';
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

/** The command a URL stands for, as if it had been typed (SPEC §4). */
export function forPath(path: string, known: Known): { input: string; command: Printed } {
  const input = pathToCommand(path.replace(/\/+$/, '') || '/').trim();
  const parsed = parseCommand(input, known);
  if (parsed.kind === 'show') return { input: routeToCommand(parsed.route), command: parsed };
  // Not a screen. Built-ins such as /clear have no URL, so they are unknown too.
  const suggestion = parsed.kind === 'unknown' ? parsed.suggestion : undefined;
  return { input, command: { kind: 'unknown', input, suggestion } };
}

/** A fresh session at `path` behaves as if its command had just been typed. */
export function startSession(path: string, known: Known): Session {
  return { entries: [{ id: 0, ...forPath(path, known) }], nextId: 1 };
}

/** Adds what a command printed to the session. */
export function apply(session: Session, input: string, command: Command | Printed): Session {
  if (command.kind === 'empty') return session;
  if (command.kind === 'clear') return { ...session, entries: [] };
  const entry: Entry = { id: session.nextId, input: input.trim(), command };
  return { entries: [...session.entries, entry], nextId: session.nextId + 1 };
}
