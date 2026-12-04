import { builtins as parserBuiltins } from './parseCommand.ts';
import { placement, routeToCommand, routeToPath } from './routes.ts';
import type { Route } from './types.ts';

/** One row of the help table (reference/html/command-set.html). */
export interface HelpRow {
  command: string;
  url: string;
  /** inline: prints in the main terminal; tab: opens a tab; file: a download. */
  where: 'inline' | 'tab' | 'file';
}

/** One route of each kind, with placeholders for the slugs. */
const kinds: Route[] = [
  { screen: 'home' },
  { screen: 'about' },
  { screen: 'services' },
  { screen: 'service', name: '<name>' },
  { screen: 'clients' },
  { screen: 'client', client: '<client>' },
  { screen: 'project', client: '<client>', project: '<project>' },
  { screen: 'writing' },
  { screen: 'article', slug: '<slug>' },
  { screen: 'contact' },
  { screen: 'cv' },
];

/** Every screen's command, URL and where it opens, from the parser's own rules, then the download. */
export const helpRows: HelpRow[] = [
  ...kinds.map((route): HelpRow => ({
    command: routeToCommand(route),
    url: routeToPath(route).replace(/<([^>]+)>/g, ':$1'),
    where: placement(route) === 'tab' ? 'tab' : 'inline',
  })),
  { command: 'cv --download', url: '/cv.pdf', where: 'file' },
];

/** Commands that work on every screen and have no URL (SPEC §4): the parser's, and `tab <n>`. */
export const builtins = [...parserBuiltins, 'tab <n>'];

/** Every command as help writes it: the one list help.md, completion and tests share. */
export const helpCommands = [...helpRows.map((row) => row.command), ...builtins];
