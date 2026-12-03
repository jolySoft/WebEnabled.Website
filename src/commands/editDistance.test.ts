import { describe, expect, it } from 'vitest';
import { editDistance } from './editDistance.ts';

describe('editDistance', () => {
  it.each([
    ['about', 'about', 0],
    ['', 'help', 4],
    ['help', '', 4],
    ['abot', 'about', 1],
    ['abouts', 'about', 1],
    ['abput', 'about', 1],
    ['abuot', 'about', 2],
    ['contcat', 'contact', 2],
    ['projets', 'clients', 5],
  ])('%s to %s is %i', (a, b, distance) => {
    expect(editDistance(a, b)).toBe(distance);
  });
});
