import { describe, expect, it } from 'vitest';
import { builtins, helpCommands, helpRows } from './help.ts';
import { builtins as parserBuiltins } from './parseCommand.ts';

describe('helpRows', () => {
  it('lists every screen from the routes, with its URL and where it opens, then the download', () => {
    expect(helpRows).toEqual([
      { command: 'home', url: '/', where: 'inline' },
      { command: 'about', url: '/about', where: 'inline' },
      { command: 'services', url: '/services', where: 'inline' },
      { command: 'services <name>', url: '/services/:name', where: 'tab' },
      { command: 'clients', url: '/clients', where: 'inline' },
      { command: 'clients <client>', url: '/clients/:client', where: 'tab' },
      { command: 'clients <client>/<project>', url: '/clients/:client/:project', where: 'tab' },
      { command: 'writing', url: '/writing', where: 'inline' },
      { command: 'writing <slug>', url: '/writing/:slug', where: 'tab' },
      { command: 'contact', url: '/contact', where: 'inline' },
      { command: 'cv', url: '/cv', where: 'inline' },
      { command: 'cv --download', url: '/cv.pdf', where: 'file' },
    ]);
  });

  it('lists the built-ins, which have no URL', () => {
    expect(builtins).toEqual(['help', 'back', 'close', 'clear', 'tab <n>']);
  });
});

describe('helpCommands', () => {
  it("is every row's command, then the built-ins, which include the parser's own", () => {
    expect(helpCommands).toEqual([...helpRows.map((row) => row.command), ...builtins]);
    expect(builtins).toEqual([...parserBuiltins, 'tab <n>']);
  });
});
