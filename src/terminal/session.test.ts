import { describe, expect, it } from 'vitest';
import type { Known } from '../commands/types.ts';
import { parseCommand } from '../commands/parseCommand.ts';
import { apply, forPath, revisit, startSession, type Session } from './session.ts';

const known: Known = { services: ['agile'], clients: { acme: ['billing-rebuild'] }, articles: [] };
const home = { kind: 'show', route: { screen: 'home' } } as const;
const run = (session: Session, input: string, slugs: Known) =>
  apply(session, input, parseCommand(input, slugs));
const runAll = (...inputs: string[]) =>
  inputs.reduce<Session>((session, input) => run(session, input, known), startSession('/', known));

describe('session', () => {
  it('starts as if home had just been typed', () => {
    expect(startSession('/', known).entries).toEqual([{ id: 0, input: 'home', command: home }]);
  });

  it('appends each command with its trimmed input and output', () => {
    const { entries } = runAll('  Home ', 'abuot');

    expect(entries.map(({ input, command }) => ({ input, command }))).toEqual([
      { input: 'home', command: home },
      { input: 'Home', command: home },
      { input: 'abuot', command: { kind: 'unknown', input: 'abuot', suggestion: 'about' } },
    ]);
    expect(new Set(entries.map((e) => e.id)).size).toBe(3);
  });

  it('does nothing for blank input', () => {
    const session = startSession('/', known);

    expect(run(session, '   ', known)).toBe(session);
  });

  it('clears the scrollback, and keeps ids unique afterwards', () => {
    const cleared = runAll('home', 'clear');
    expect(cleared.entries).toEqual([]);

    const after = run(cleared, 'home', known);
    expect(after.entries).toHaveLength(1);
    expect(runAll('home').entries.map((e) => e.id)).not.toContain(after.entries[0]?.id);
  });
});

describe('session from a URL', () => {
  it.each([
    ['/', 'home', { kind: 'show', route: { screen: 'home' } }],
    ['/about', 'about', { kind: 'show', route: { screen: 'about' } }],
    [
      '/clients/acme/billing-rebuild',
      'clients acme/billing-rebuild',
      { kind: 'show', route: { screen: 'project', client: 'acme', project: 'billing-rebuild' } },
    ],
    ['/nope', 'nope', { kind: 'unknown', input: 'nope', suggestion: 'home' }],
    ['/clear', 'clear', { kind: 'unknown', input: 'clear', suggestion: undefined }],
    ['/back', 'back', { kind: 'unknown', input: 'back', suggestion: undefined }],
    ['/nope/', 'nope', { kind: 'unknown', input: 'nope', suggestion: 'home' }],
    ['/home', 'home', { kind: 'unknown', input: 'home', suggestion: 'home' }],
    ['//nope', 'nope', { kind: 'unknown', input: 'nope', suggestion: 'home' }],
  ])('starts at %s as if "%s" had been typed', (path, input, command) => {
    expect(startSession(path, known).entries).toEqual([{ id: 0, input, command }]);
    expect(forPath(path, known)).toEqual({ input, command });
  });
});

describe('session revisited by browser history', () => {
  it('brings back the latest entry showing that URL, without printing it again', () => {
    const session = runAll('about', 'services agile', 'home', 'about');

    const back = revisit(session, '/about', known);

    expect(back.entries).toBe(session.entries);
    expect(back.revisit?.id).toBe(session.entries.at(-1)?.id);
    expect(revisit(session, '/', known).revisit?.id).toBe(session.entries.at(-2)?.id);
  });

  it('marks every revisit afresh, so the view moves each time', () => {
    const session = runAll('about');

    expect(revisit(session, '/about', known).revisit).not.toBe(
      revisit(session, '/about', known).revisit,
    );
  });

  it("prints the URL's screen when it is no longer in the scrollback", () => {
    const session = runAll('about', 'clear');

    const back = revisit(session, '/about', known);

    expect(back.entries.map((e) => e.input)).toEqual(['about']);
    expect(back.revisit).toBeUndefined();
  });

  it('brings back the very entry the history entry was pushed for, even with a later copy', () => {
    const session = runAll('about', 'contact', 'about');

    expect(revisit(session, '/about', known, 1).revisit?.id).toBe(1);
  });

  it('brings back an unknown URL by its entry, without printing it again', () => {
    const session = run(startSession('/nope', known), 'about', known);

    const back = revisit(session, '/nope', known, 0);

    expect(back.entries).toBe(session.entries);
    expect(back.revisit?.id).toBe(0);
  });

  it('prints the screen again when its recorded entry was cleared, rather than jump to another copy', () => {
    const session = runAll('about', 'clear', 'about');

    const back = revisit(session, '/about', known, 1);

    expect(back.revisit).toBeUndefined();
    expect(back.entries.map((e) => e.input)).toEqual(['about', 'about']);
  });

  it('falls back to the URL when no entry was recorded', () => {
    const session = runAll('about', 'contact');

    expect(revisit(session, '/about', known).revisit?.id).toBe(1);
  });

  it('matches the canonical URL, so another spelling of it is found', () => {
    const session = runAll('About');

    expect(revisit(session, '/About/', known).revisit?.id).toBe(1);
  });
});
