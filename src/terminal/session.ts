import { parseCommand } from '../commands/parseCommand.ts';
import {
  canonicalPath,
  pathToCommand,
  pathToRoute,
  routeToCommand,
  routeToPath,
} from '../commands/routes.ts';
import type { Command, Known } from '../commands/types.ts';

/** A command that prints something; Output decides what. */
export type Printed =
  | Exclude<Command, { kind: 'empty' }>
  | { kind: 'no-history' }
  | { kind: 'no-such-tab'; n: number }
  | { kind: 'candidates'; list: string[] };

/** One command in the scrollback: what was typed and what it parsed to. */
export interface Entry {
  id: number;
  input: string;
  command: Printed;
}

export interface Session {
  entries: Entry[];
  nextId: number;
  /** The entry browser history last came back to; a new object each time. */
  revisit?: { id: number };
  /** The entry the main terminal is showing: the last printed or revisited. */
  current?: number;
}

/** The command a URL stands for, as if it had been typed (SPEC §4). */
export function forPath(path: string, known: Known): { input: string; command: Printed } {
  const route = pathToRoute(canonicalPath(path, known), known);
  if (route) return { input: routeToCommand(route), command: { kind: 'show', route } };
  // Not a screen's URL. Built-ins have no URL, and `/home` isn't home's (`/` is),
  // so these are unknown; a screen reached by another spelling is suggested.
  const input = pathToCommand(canonicalPath(path, known)).trim();
  const parsed = parseCommand(input, known);
  const suggestion =
    parsed.kind === 'unknown'
      ? parsed.suggestion
      : parsed.kind === 'show'
        ? routeToCommand(parsed.route)
        : undefined;
  return { input, command: { kind: 'unknown', input, suggestion } };
}

/** A fresh session at `path` behaves as if its command had just been typed. */
export function startSession(path: string, known: Known): Session {
  return { entries: [{ id: 0, ...forPath(path, known) }], nextId: 1, current: 0 };
}

/**
 * Browser history landed on `path` in the main terminal: bring back `entry`, the
 * one its history entry was pushed for, or else the latest entry showing the
 * URL. Print it only if it is no longer in the scrollback.
 */
export function revisit(session: Session, path: string, known: Known, entry?: number): Session {
  const canonical = canonicalPath(path, known);
  const printed = forPath(path, known);
  // `entry` is whatever was on screen at this URL in this visit (useUrl drops
  // ids from earlier page loads), help or an error included; if it was cleared,
  // the screen is printed again rather than another copy jumped to. With no
  // entry recorded, the latest entry showing the URL itself.
  const shows = ({ command, input }: Entry) =>
    command.kind === 'show'
      ? routeToPath(command.route) === canonical
      : command.kind === 'unknown' && input === printed.input;
  const earlier =
    entry === undefined
      ? session.entries.findLast(shows)
      : session.entries.find((e) => e.id === entry);
  if (earlier) return { ...session, revisit: { id: earlier.id }, current: earlier.id };
  return apply(session, printed.input, printed.command);
}

/** Adds what a command printed to the session. */
export function apply(session: Session, input: string, command: Command | Printed): Session {
  if (command.kind === 'empty') return session;
  if (command.kind === 'clear') return { entries: [], nextId: session.nextId };
  const entry: Entry = { id: session.nextId, input: input.trim(), command };
  return { entries: [...session.entries, entry], nextId: session.nextId + 1, current: entry.id };
}
