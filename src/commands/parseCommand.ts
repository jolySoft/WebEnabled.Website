import { editDistance } from './editDistance.ts';
import { allRoutes, commandToPath, pathToCommand, pathToRoute, routeToCommand } from './routes.ts';
import type { Command, Known } from './types.ts';

export const builtins = ['help', 'back', 'close', 'clear'] as const;
type Builtin = (typeof builtins)[number];
const isBuiltin = (text: string): text is Builtin => (builtins as readonly string[]).includes(text);

/** Every valid command, in its canonical form, for suggestions (and later, completion). */
export function allCommands(known: Known): string[] {
  return [...allRoutes(known).map(routeToCommand), 'cv --download', ...builtins];
}

/**
 * Parses one line of input (SPEC §4, §5): trimmed, case-insensitive, slugs
 * checked. The singular `service` and `client` are read as `services` and
 * `clients`, the natural thing to type after a list.
 */
export function parseCommand(input: string, known: Known): Command {
  const text = input
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .replace(/^(service|client)(?= |$)/, '$1s');
  if (text === '') return { kind: 'empty' };
  if (isBuiltin(text)) return { kind: text };
  if (text === 'cv --download') return { kind: 'download', path: '/cv.pdf' };

  const tab = /^tab ([1-9]\d*)$/.exec(text);
  if (tab) return { kind: 'tab', n: Number(tab[1]) };

  // `clients acme billing-rebuild` and `clients acme/billing-rebuild` are the same path.
  const route = pathToRoute(commandToPath(text), known);
  if (route) return { kind: 'show', route };

  // Compare the canonical form too, so a typo in `clients acme billing-rebuild` still matches.
  const canonical = pathToCommand(commandToPath(text));
  // `tab <n>` has no fixed list, so offer it with the number typed (or 1).
  const typedNumber = Number(/\d+/.exec(text)?.[0]);
  const candidates = [...allCommands(known), `tab ${typedNumber >= 1 ? typedNumber : 1}`];
  return {
    kind: 'unknown',
    input: input.trim(),
    suggestion: suggest(text, canonical, candidates, known),
  };
}

/**
 * A bare service, client (or client/project) or article name suggests its full
 * command. A name more than one list has is left alone rather than guessed, and
 * isn't treated as a typo either. Anything else gets the closest command.
 */
function suggest(text: string, canonical: string, candidates: string[], known: Known) {
  const named = ['services', 'clients', 'writing'].flatMap((list) => {
    const route = pathToRoute(commandToPath(`${list} ${text}`), known);
    return route ? [routeToCommand(route)] : [];
  });
  if (named.length > 0) return named.length === 1 ? named[0] : undefined;
  return closest([text, canonical], candidates);
}

/**
 * The nearest command within an edit distance of two; the first wins a tie. Short
 * commands allow fewer edits, so `ls` or `x` do not suggest `cv`.
 */
function closest(inputs: string[], commands: string[]): string | undefined {
  let best: { command: string; distance: number } | undefined;
  for (const command of commands) {
    const distance = Math.min(...inputs.map((input) => editDistance(input, command)));
    const allowed = Math.min(2, Math.floor(command.length / 2));
    if (distance <= allowed && (!best || distance < best.distance)) best = { command, distance };
  }
  return best?.command;
}

/** The canonical way to type a command, as `help` and `allCommands` write it. */
export function commandText(command: Command): string {
  switch (command.kind) {
    case 'show':
      return routeToCommand(command.route);
    case 'download':
      return 'cv --download';
    case 'tab':
      return `tab ${command.n}`;
    case 'unknown':
      return command.input;
    case 'empty':
      return '';
    default:
      return command.kind;
  }
}
