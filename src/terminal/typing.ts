/** The whole typing animation stays within this, under the spec's 300 ms (SPEC §6). */
const budget = 240;
/** Short commands type at this pace rather than all at once. */
const fastest = 30;

/** The delay before each character appears, or none when not animating. */
export function typingDelays(text: string, animate: boolean): number[] {
  if (!animate || text.length === 0) return [];
  const each = Math.min(fastest, Math.floor(budget / text.length));
  return Array.from({ length: text.length }, () => each);
}

type Media = (query: string) => { matches: boolean };

/** Animate only on a desktop (a fine pointer that can hover) with motion allowed. */
export function shouldAnimate(media: Media | undefined): boolean {
  if (!media) return false;
  return (
    media('(hover: hover) and (pointer: fine)').matches &&
    !media('(prefers-reduced-motion: reduce)').matches
  );
}
