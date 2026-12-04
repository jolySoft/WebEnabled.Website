import { describe, expect, it } from 'vitest';
import { commandText, parseCommand } from './parseCommand.ts';
import type { Command, Known } from './types.ts';

const known: Known = {
  services: ['agile', 'engineering'],
  clients: { acme: ['billing-rebuild'], globex: [] },
  articles: ['on-teams'],
};
const parse = (input: string) => parseCommand(input, known);
const unknown = (input: string, suggestion?: string): Command => ({
  kind: 'unknown',
  input,
  suggestion,
});

describe('parseCommand', () => {
  it.each([
    ['home', { screen: 'home' }],
    ['about', { screen: 'about' }],
    ['services', { screen: 'services' }],
    ['services agile', { screen: 'service', name: 'agile' }],
    ['clients', { screen: 'clients' }],
    ['clients acme', { screen: 'client', client: 'acme' }],
    [
      'clients acme/billing-rebuild',
      { screen: 'project', client: 'acme', project: 'billing-rebuild' },
    ],
    [
      'clients acme billing-rebuild',
      { screen: 'project', client: 'acme', project: 'billing-rebuild' },
    ],
    ['writing', { screen: 'writing' }],
    ['writing on-teams', { screen: 'article', slug: 'on-teams' }],
    ['contact', { screen: 'contact' }],
    ['cv', { screen: 'cv' }],
  ])('parses "%s" to its screen', (input, route) => {
    expect(parse(input)).toEqual({ kind: 'show', route });
  });

  it('trims, ignores case and tolerates repeated spaces', () => {
    expect(parse('  Clients   ACME  Billing-Rebuild ')).toEqual({
      kind: 'show',
      route: { screen: 'project', client: 'acme', project: 'billing-rebuild' },
    });
  });

  it('parses cv --download to the PDF download', () => {
    expect(parse('cv --download')).toEqual({ kind: 'download', path: '/cv.pdf' });
  });

  it.each(['help', 'back', 'close', 'clear'] as const)('parses the built-in %s', (kind) => {
    expect(parse(kind)).toEqual({ kind });
  });

  it('parses tab with a whole number from 1', () => {
    expect(parse('tab 3')).toEqual({ kind: 'tab', n: 3 });
    expect(parse('tab 0')).toEqual(unknown('tab 0', 'tab 1'));
    expect(parse('tab two')).toEqual(unknown('tab two'));
  });

  it('treats blank input as nothing to run', () => {
    expect(parse('   ')).toEqual({ kind: 'empty' });
  });

  it.each([
    ['services dancing', undefined],
    ['clients initech', undefined],
    ['clients globex/billing-rebuild', undefined],
    ['clients acme/billing-rebuild/more', undefined],
    ['about me', undefined],
    ['/about', 'about'],
    ['home page', undefined],
  ])('rejects "%s" as unknown', (input, suggestion) => {
    expect(parse(input)).toEqual(unknown(input, suggestion));
  });

  it('suggests the closest command within an edit distance of two, keeping the input as typed', () => {
    expect(parse(' Abuot ')).toEqual(unknown('Abuot', 'about'));
    expect(parse('servics agile')).toEqual(unknown('servics agile', 'services agile'));
    expect(parse('clients acme/biling-rebuild')).toEqual(
      unknown('clients acme/biling-rebuild', 'clients acme/billing-rebuild'),
    );
    expect(parse('cv --donwload')).toEqual(unknown('cv --donwload', 'cv --download'));
    expect(parse('projets')).toEqual(unknown('projets'));
  });
});

describe('parseCommand suggestions', () => {
  it('does not suggest a short command for unrelated short input', () => {
    expect(parse('ls')).toEqual(unknown('ls'));
    expect(parse('x')).toEqual(unknown('x'));
    expect(parse('?')).toEqual(unknown('?'));
    expect(parse('cb')).toEqual(unknown('cb', 'cv'));
  });

  it('suggests tab with the number typed, or tab 1', () => {
    expect(parse('tab2')).toEqual(unknown('tab2', 'tab 2'));
    expect(parse('tab 20x')).toEqual(unknown('tab 20x', 'tab 20'));
    expect(parse('tab')).toEqual(unknown('tab', 'tab 1'));
  });

  it('suggests for typos in the space-separated project form too', () => {
    expect(parse('clients acme bilin-rebuild')).toEqual(
      unknown('clients acme bilin-rebuild', 'clients acme/billing-rebuild'),
    );
  });
});

describe('parseCommand, forgiving natural forms', () => {
  it.each([
    ['service agile', { screen: 'service', name: 'agile' }],
    ['Service Engineering', { screen: 'service', name: 'engineering' }],
    ['service', { screen: 'services' }],
    ['client acme', { screen: 'client', client: 'acme' }],
    [
      'client acme/billing-rebuild',
      { screen: 'project', client: 'acme', project: 'billing-rebuild' },
    ],
    [
      'client acme billing-rebuild',
      { screen: 'project', client: 'acme', project: 'billing-rebuild' },
    ],
    ['client', { screen: 'clients' }],
  ])('runs the singular "%s" as its plural command', (input, route) => {
    expect(parse(input)).toEqual({ kind: 'show', route });
  });

  it.each([
    ['agile', 'services agile'],
    ['Globex', 'clients globex'],
    ['on-teams', 'writing on-teams'],
    ['acme/billing-rebuild', 'clients acme/billing-rebuild'],
  ])('suggests the full command for a bare name, "%s"', (input, suggestion) => {
    expect(parse(input)).toEqual(unknown(input, suggestion));
  });

  it('suggests nothing for a bare name more than one list has', () => {
    const shared = { ...known, articles: ['agile'] };

    expect(parseCommand('agile', shared)).toEqual(unknown('agile'));
  });

  it('does not fall back to a typo suggestion for a shared name near a built-in', () => {
    const shared = { ...known, services: ['cloud'], clients: { cloud: [] } };

    expect(parseCommand('cloud', shared)).toEqual(unknown('cloud'));
  });

  it('still rejects a singular form naming nothing known', () => {
    expect(parse('service dancing')).toEqual(unknown('service dancing'));
  });
});

describe('commandText', () => {
  it.each([
    ['clients acme billing-rebuild', 'clients acme/billing-rebuild'],
    ['  ABOUT ', 'about'],
    ['home', 'home'],
    ['cv --download', 'cv --download'],
    ['tab 2', 'tab 2'],
    ['Help', 'help'],
    ['Abuot', 'Abuot'],
  ])('gives the canonical text for "%s"', (input, text) => {
    expect(commandText(parse(input))).toBe(text);
  });
});
