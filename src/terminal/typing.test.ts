import { afterEach, describe, expect, it, vi } from 'vitest';
import { shouldAnimate, shownAt, typingDuration, typingPause } from './typing.ts';

const long = `clients ${'a'.repeat(40)}/${'b'.repeat(51)}`;

describe('typingDuration and shownAt', () => {
  it.each(['cv', 'about', long])('types "%s" and runs it in under 300 ms', (text) => {
    expect(typingDuration(text, true) + typingPause).toBeLessThan(300);
  });

  it('types short commands at a readable pace', () => {
    expect(typingDuration('cv', true)).toBeGreaterThan(0);
  });

  it('shows the command at once when not animating', () => {
    expect(typingDuration('about', false)).toBe(0);
    expect(shownAt('about', 0, 0)).toBe(5);
  });

  it('reveals characters by elapsed time, so late timers catch up', () => {
    const duration = typingDuration(long, true);

    expect(shownAt(long, 0, duration)).toBe(0);
    expect(shownAt(long, duration / 2, duration)).toBe(Math.ceil(long.length / 2));
    expect(shownAt(long, duration, duration)).toBe(long.length);
    expect(shownAt(long, duration * 3, duration)).toBe(long.length);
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
