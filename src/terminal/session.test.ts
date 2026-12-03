import { describe, expect, it } from 'vitest';
import type { Known } from '../commands/types.ts';
import { run, startSession, type Session } from './session.ts';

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
