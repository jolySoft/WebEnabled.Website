import { useCallback, useEffect, useRef } from 'react';

/** The whole typing animation stays within this, under the spec's 300 ms (SPEC §6). */
const budget = 240;
/** Short commands type at this pace rather than all at once. */
const fastest = 30;

/** Milliseconds per character, or 0 to show the command at once. */
export function typingStep(text: string, animate: boolean): number {
  if (!animate || text.length === 0) return 0;
  return Math.min(fastest, Math.floor(budget / (text.length + 1)));
}

/** Animate only on a desktop (a fine pointer that can hover) with motion allowed. */
export function shouldAnimate(): boolean {
  if (typeof window.matchMedia !== 'function') return false;
  return (
    window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Types `text` into the prompt a character at a time with `show`, then calls
 * `done`. `cancel` stops it (the visitor typed); `finish` completes it now (they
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
    (text: string) => {
      cancel();
      const step = typingStep(text, shouldAnimate());
      if (step === 0) return latest.current.done(text);
      pending.current = text;
      let shown = 0;
      const tick = () => {
        if (shown === text.length) return finish();
        shown += 1;
        latest.current.show(text.slice(0, shown));
        timer.current = setTimeout(tick, step);
      };
      timer.current = setTimeout(tick, step);
    },
    [cancel, finish],
  );

  return { type, cancel, finish };
}

export const typingPause = 0;
export function typingDuration(_text: string, _animate: boolean): number {
  return 0;
}
export function shownAt(_text: string, _elapsed: number, _duration: number): number {
  return 0;
}
