import { helpCommands } from '../commands/help.ts';
import type { Known } from '../commands/types.ts';

export interface Completion {
  /** The prompt's new text. */
  text: string;
  /** Full commands to list when several match. */
  candidates: string[];
}

/** Every command name, and which take an argument, from the help table's commands. */
const names = [...new Set(helpCommands.map((command) => command.split(' ')[0] ?? ''))].sort();
const withArgument = new Set(
  helpCommands.filter((command) => command.includes(' ')).map((command) => command.split(' ')[0]),
);

function commonPrefix(words: string[]): string {
  const [first = '', ...rest] = words;
  let length = first.length;
  for (const word of rest) {
    while (!word.startsWith(first.slice(0, length))) length -= 1;
  }
  return first.slice(0, length);
}

/** Completes `options` matching `typed`: in full for one, to their common prefix for several. */
function completeFrom(options: string[], typed: string, toText: (option: string) => string) {
  const matches = options.filter((option) => option.startsWith(typed));
  if (matches.length === 1) return { text: toText(matches[0] ?? ''), candidates: [] };
  if (matches.length === 0) return undefined;
  return { text: toText(commonPrefix(matches)), candidates: matches.map(toText) };
}

/** Tab completion (SPEC §5): the command name first, then its argument from the known slugs. */
export function complete(input: string, known: Known): Completion {
  // Repeated spaces count as one, as in the parser.
  const text = input.trimStart().toLowerCase().replace(/\s+/g, ' ');
  const space = text.indexOf(' ');
  const unchanged = { text: input, candidates: [] };

  if (space < 0) {
    const done = completeFrom(names, text, (name) => name);
    if (!done) return unchanged;
    // A single command that takes an argument gets its space, ready for the next Tab.
    if (done.candidates.length === 0 && withArgument.has(done.text)) {
      return { ...done, text: `${done.text} ` };
    }
    return done;
  }

  const name = text.slice(0, space);
  // A space may stand for the slash between a client and a project.
  const argument = text
    .slice(space + 1)
    .trimStart()
    .replace(' ', '/');
  const full = (option: string) => `${name} ${option}`;
  let options: string[] = [];
  if (name === 'services') options = known.services;
  if (name === 'writing') options = known.articles;
  if (name === 'cv') options = ['--download'];
  if (name === 'clients') {
    const slash = argument.indexOf('/');
    const client = argument.slice(0, slash);
    options =
      slash < 0
        ? Object.keys(known.clients)
        : Object.hasOwn(known.clients, client)
          ? (known.clients[client] ?? []).map((project) => `${client}/${project}`)
          : [];
  }
  return completeFrom(options, argument, full) ?? unchanged;
}
