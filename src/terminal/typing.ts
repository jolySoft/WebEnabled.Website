import { useCallback, useEffect, useRef } from 'react';

/** Typing takes at most this long (SPEC §6: the whole tap under 300 ms). */
const budget = 240;
/** Short commands type at this pace rather than all at once. */
const fastest = 30;
/** A beat on the whole command before it runs. */
export const typingPause = 40;

/** How long typing `text` takes, or 0 to show it at once. */
export function typingDuration(text: string, animate: boolean): number {
  return animate ? Math.min(budget, fastest * text.length) : 0;
}

/**
 * How many characters show `elapsed` ms into typing. It goes by the clock, not by
 * counting timer ticks, because browsers delay chained timers (at least 4 ms each).
 */
export function shownAt(text: string, elapsed: number, duration: number): number {
  if (duration <= 0) return text.length;
  return Math.min(text.length, Math.ceil((text.length * elapsed) / duration));
}

/** A desktop: a fine pointer that can hover. Unknown counts as not. */
export function isDesktop(): boolean {
  return (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(hover: hover) and (pointer: fine)').matches
  );
}

/** Animate only on a desktop with motion allowed. */
export function shouldAnimate(): boolean {
  return isDesktop() && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Types `text` into the prompt with `show`, then calls `done`; without
 * animation it calls `done` at once. `cancel` stops it (the visitor typed); `finish` completes it now (they
 * pressed Enter) and returns whether anything was being typed.
 */
export function useTypewriter(show: (text: string) => void, done: (text: string) => void) {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const pending = useRef<string | undefined>(undefined);
  const latest = useRef({ show, done });
  useEffect(() => {
    latest.current = { show, done };
  });

  const cancel = useCallback(() => {
    clearTimeout(timer.current);
    pending.current = undefined;
  }, []);
  useEffect(() => cancel, [cancel]);

  const finish = useCallback(() => {
    const text = pending.current;
    cancel();
    if (text === undefined) return false;
    latest.current.done(text);
    return true;
  }, [cancel]);

  const type = useCallback(
    (text: string, animate: boolean) => {
      cancel();
      const duration = typingDuration(text, animate);
      if (duration === 0) return latest.current.done(text);
      pending.current = text;
      const start = Date.now();
      const tick = () => {
        const elapsed = Date.now() - start;
        if (elapsed >= duration + typingPause) return finish();
        latest.current.show(text.slice(0, shownAt(text, elapsed, duration)));
        timer.current = setTimeout(tick, Math.min(fastest, duration + typingPause - elapsed));
      };
      tick();
    },
    [cancel, finish],
  );

  return { type, cancel, finish };
}
