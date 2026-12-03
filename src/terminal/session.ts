import { parseCommand } from '../commands/parseCommand.ts';
import { pathToCommand, pathToRoute, routeToCommand } from '../commands/routes.ts';
import type { Command, Known } from '../commands/types.ts';

const noSlugs: Known = { services: [], clients: {}, articles: [] };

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
  const route = pathToRoute(path, known);
  if (route) return { input: routeToCommand(route), command: { kind: 'show', route } };
  // Not a screen. Built-ins such as /clear have no URL, so they are unknown too.
  const input = pathToCommand(path);
  const parsed = parseCommand(input, known);
  const suggestion = parsed.kind === 'unknown' ? parsed.suggestion : undefined;
  return { input, command: { kind: 'unknown', input, suggestion } };
}

/** A fresh session at `path` behaves as if its command had just been typed. */
export function startSession(path = '/', known: Known = noSlugs): Session {
  return { entries: [{ id: 0, ...forPath(path, known) }], nextId: 1 };
}

/** Adds what a command printed to the session; `back` with no history goes nowhere. */
export function apply(
  session: Session,
  input: string,
  command: Command | Printed,
  { canGoBack }: { canGoBack: boolean },
): Session {
  if (command.kind === 'empty') return session;
  if (command.kind === 'clear') return { ...session, entries: [] };
  const printed: Printed = command.kind === 'back' && !canGoBack ? { kind: 'no-history' } : command;
  const entry: Entry = { id: session.nextId, input: input.trim(), command: printed };
  return { entries: [...session.entries, entry], nextId: session.nextId + 1 };
}

/** Parses and applies one line of input. */
export function run(session: Session, input: string, known: Known): Session {
  return apply(session, input, parseCommand(input, known), { canGoBack: true });
}
