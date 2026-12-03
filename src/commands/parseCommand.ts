import { editDistance } from './editDistance.ts';
import { allRoutes, commandToPath, pathToRoute, routeToCommand } from './routes.ts';
import type { Command, Known } from './types.ts';

const builtins = ['help', 'back', 'close', 'clear'] as const;
type Builtin = (typeof builtins)[number];
const isBuiltin = (text: string): text is Builtin => (builtins as readonly string[]).includes(text);

/** Every valid command, in its canonical form, for suggestions (and later, completion). */
export function allCommands(known: Known): string[] {
  return [...allRoutes(known).map(routeToCommand), 'cv --download', ...builtins];
}

/** Parses one line of input (SPEC §4, §5): trimmed, case-insensitive, slugs checked. */
export function parseCommand(input: string, known: Known): Command {
  const text = input.trim().replace(/\s+/g, ' ').toLowerCase();
  if (text === '') return { kind: 'empty' };
  if (isBuiltin(text)) return { kind: text };
  if (text === 'cv --download') return { kind: 'download', path: '/cv.pdf' };

  const tab = /^tab ([1-9]\d*)$/.exec(text);
  if (tab) return { kind: 'tab', n: Number(tab[1]) };

  // `clients acme billing-rebuild` and `clients acme/billing-rebuild` are the same path.
  const route = pathToRoute(commandToPath(text), known);
  if (route) return { kind: 'show', route };

  return { kind: 'unknown', input: input.trim(), suggestion: closest(text, allCommands(known)) };
}

/** The nearest command within an edit distance of two; the first wins a tie. */
function closest(text: string, commands: string[]): string | undefined {
  let best: { command: string; distance: number } | undefined;
  for (const command of commands) {
    const distance = editDistance(text, command);
    if (distance <= 2 && (!best || distance < best.distance)) best = { command, distance };
  }
  return best?.command;
}
