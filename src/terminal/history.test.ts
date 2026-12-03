import { describe, expect, it } from 'vitest';
import type { Known } from '../commands/types.ts';
import { canonicalPath } from './history.ts';

const known: Known = { services: [], clients: { acme: [] }, articles: [] };

describe('canonicalPath', () => {
  it.each([
    ['/', '/'],
    ['/About/', '/about'],
    ['/clients/ACME', '/clients/acme'],
    ['/nope/', '/nope'],
    // A leading // would make history treat the rest as another host.
    ['//nope', '/nope'],
    ['///', '/'],
  ])('spells %s as %s', (path, canonical) => {
    expect(canonicalPath(path, known)).toBe(canonical);
  });
});
