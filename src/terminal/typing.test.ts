import { afterEach, describe, expect, it, vi } from 'vitest';
import { shouldAnimate, typingStep } from './typing.ts';

describe('typingStep', () => {
  it.each(['cv', 'about', 'clients euromoney-institutional-investor/platform-sync'])(
    'types "%s" with a final beat in under 300 ms',
    (text) => {
      const step = typingStep(text, true);

      expect(step).toBeGreaterThanOrEqual(0);
      expect(step * (text.length + 1)).toBeLessThan(300);
    },
  );

  it('types short commands at a readable pace', () => {
    expect(typingStep('cv', true)).toBeGreaterThan(0);
  });

  it('shows the command at once when not animating', () => {
    expect(typingStep('about', false)).toBe(0);
  });
});

describe('shouldAnimate', () => {
  const desktop = '(hover: hover) and (pointer: fine)';
  const reduced = '(prefers-reduced-motion: reduce)';
  const media = (matching: string[]) =>
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: matching.includes(query) }));
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('animates on a desktop with motion allowed', () => {
    media([desktop]);
    expect(shouldAnimate()).toBe(true);
  });

  it('does not animate when motion is reduced or on touch', () => {
    media([desktop, reduced]);
    expect(shouldAnimate()).toBe(false);
    media([]);
    expect(shouldAnimate()).toBe(false);
  });

  it('does not animate when it cannot tell', () => {
    vi.stubGlobal('matchMedia', undefined);
    expect(shouldAnimate()).toBe(false);
  });
});
