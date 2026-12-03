import { describe, expect, it } from 'vitest';
import type { Known } from '../commands/types.ts';
import { apply, forPath, run, startSession, type Session } from './session.ts';

const known: Known = { services: ['agile'], clients: { acme: ['billing-rebuild'] }, articles: [] };
const home = { kind: 'show', route: { screen: 'home' } } as const;
const runAll = (...inputs: string[]) =>
  inputs.reduce<Session>((session, input) => run(session, input, known), startSession());

describe('session', () => {
  it('starts as if home had just been typed', () => {
    expect(startSession().entries).toEqual([{ id: 0, input: 'home', command: home }]);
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
    const session = startSession();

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
  ])('starts at %s as if "%s" had been typed', (path, input, command) => {
    expect(startSession(path, known).entries).toEqual([{ id: 0, input, command }]);
    expect(forPath(path, known)).toEqual({ input, command });
  });

  it('records back as going nowhere when there is no history', () => {
    const back = { kind: 'back' } as const;

    expect(apply(startSession(), 'back', back, { canGoBack: true }).entries[1]?.command).toEqual(
      back,
    );
    expect(apply(startSession(), 'back', back, { canGoBack: false }).entries[1]?.command).toEqual({
      kind: 'no-history',
    });
  });
});
