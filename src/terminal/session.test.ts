import { describe, expect, it } from 'vitest';
import type { Known } from '../commands/types.ts';
import { run, startSession, type Session } from './session.ts';

const known: Known = { services: ['agile'], clients: { acme: ['billing-rebuild'] }, articles: [] };
const runAll = (...inputs: string[]) =>
  inputs.reduce<Session>((session, input) => run(session, input, known), startSession());

describe('session', () => {
  it('starts as if home had just been typed', () => {
    expect(startSession().entries).toEqual([{ id: 0, input: 'home', output: { kind: 'home' } }]);
  });

  it('appends each command with its trimmed input and output', () => {
    const { entries } = runAll('  Home ', 'abuot');

    expect(entries.map(({ input, output }) => ({ input, output }))).toEqual([
      { input: 'home', output: { kind: 'home' } },
      { input: 'Home', output: { kind: 'home' } },
      { input: 'abuot', output: { kind: 'unknown', input: 'abuot', suggestion: 'about' } },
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

  it('marks commands whose screens come in later slices as not available yet', () => {
    const { entries } = runAll('About', 'clients  acme billing-rebuild', 'help', 'tab 2');

    expect(entries.slice(1).map((e) => e.output)).toEqual([
      { kind: 'unavailable', command: 'about' },
      { kind: 'unavailable', command: 'clients acme billing-rebuild' },
      { kind: 'unavailable', command: 'help' },
      { kind: 'unavailable', command: 'tab 2' },
    ]);
  });
});
