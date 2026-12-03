import { describe, expect, it } from 'vitest';
import type { Known } from '../commands/types.ts';
import { complete } from './complete.ts';

const known: Known = {
  services: ['agile', 'engineering'],
  clients: { acme: ['billing-rebuild', 'brand'], 'acme-media': [], globex: [] },
  articles: ['on-teams', 'on-testing'],
};
const tab = (input: string) => complete(input, known);

describe('complete', () => {
  it('completes a command name in full, with a space when it takes an argument', () => {
    expect(tab('ab')).toEqual({ text: 'about', candidates: [] });
    expect(tab('serv')).toEqual({ text: 'services ', candidates: [] });
    expect(tab('W')).toEqual({ text: 'writing ', candidates: [] });
  });

  it('completes several names to their common prefix and lists them', () => {
    expect(tab('c')).toEqual({
      text: 'c',
      candidates: ['clear', 'clients', 'close', 'contact', 'cv'],
    });
    expect(tab('cl')).toEqual({ text: 'cl', candidates: ['clear', 'clients', 'close'] });
    expect(tab('cli')).toEqual({ text: 'clients ', candidates: [] });
  });

  it('completes arguments from the known slugs', () => {
    expect(tab('services a')).toEqual({ text: 'services agile', candidates: [] });
    expect(tab('writing on-te')).toEqual({
      text: 'writing on-te',
      candidates: ['writing on-teams', 'writing on-testing'],
    });
    expect(tab('writing on-tea')).toEqual({ text: 'writing on-teams', candidates: [] });
    expect(tab('cv --d')).toEqual({ text: 'cv --download', candidates: [] });
  });

  it('completes clients, then their projects after a slash or a space', () => {
    expect(tab('clients g')).toEqual({ text: 'clients globex', candidates: [] });
    expect(tab('clients acme')).toEqual({
      text: 'clients acme',
      candidates: ['clients acme', 'clients acme-media'],
    });
    expect(tab('clients acme/b')).toEqual({
      text: 'clients acme/b',
      candidates: ['clients acme/billing-rebuild', 'clients acme/brand'],
    });
    expect(tab('clients acme bi')).toEqual({
      text: 'clients acme/billing-rebuild',
      candidates: [],
    });
  });

  it('treats repeated spaces as one, as the parser does', () => {
    expect(tab('clients  acme  bi')).toEqual({
      text: 'clients acme/billing-rebuild',
      candidates: [],
    });
  });

  it('adds a space after cv, so a second Tab can reach --download', () => {
    expect(tab('cv')).toEqual({ text: 'cv ', candidates: [] });
  });

  it('leaves input alone when nothing matches', () => {
    expect(tab('xyz')).toEqual({ text: 'xyz', candidates: [] });
    expect(tab('services x')).toEqual({ text: 'services x', candidates: [] });
    expect(tab('about me')).toEqual({ text: 'about me', candidates: [] });
    expect(tab('clients nope/x')).toEqual({ text: 'clients nope/x', candidates: [] });
  });

  it('lists every command for empty input', () => {
    expect(tab('').candidates).toContain('about');
    expect(tab('').text).toBe('');
  });
});
