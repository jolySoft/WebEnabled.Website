import { describe, expect, it } from 'vitest';
import { shouldAnimate, typingDelays } from './typing.ts';

const sum = (delays: number[]) => delays.reduce((a, b) => a + b, 0);

describe('typingDelays', () => {
  it.each(['cv', 'about', 'clients euromoney-institutional-investor/platform-sync'])(
    'gives "%s" one delay per character, under 300 ms in all',
    (text) => {
      const delays = typingDelays(text, true);

      expect(delays).toHaveLength(text.length);
      expect(sum(delays)).toBeLessThan(300);
      expect(delays.every((d) => d >= 0)).toBe(true);
    },
  );

  it('types short commands at a readable pace', () => {
    expect(sum(typingDelays('cv', true))).toBeGreaterThan(0);
  });

  it('gives no delays when not animating', () => {
    expect(typingDelays('about', false)).toEqual([]);
  });
});

describe('shouldAnimate', () => {
  const media = (matching: string[]) => (query: string) => ({ matches: matching.includes(query) });
  const desktop = '(hover: hover) and (pointer: fine)';
  const reduced = '(prefers-reduced-motion: reduce)';

  it('animates on a desktop with motion allowed', () => {
    expect(shouldAnimate(media([desktop]))).toBe(true);
  });

  it('does not animate when motion is reduced, on touch, or when it cannot tell', () => {
    expect(shouldAnimate(media([desktop, reduced]))).toBe(false);
    expect(shouldAnimate(media([]))).toBe(false);
    expect(shouldAnimate(undefined)).toBe(false);
  });
});
