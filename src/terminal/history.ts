/**
 * The URL layer (SPEC §4, ADR 0004). Each history entry records its depth in
 * this visit, so `back` on the first page doesn't leave the site.
 */

/** How many entries of this visit are behind the current one. */
export function historyDepth(): number {
  const state = window.history.state as { depth?: number } | null;
  return state?.depth ?? 0;
}

/** Marks the page a visit starts on, unless it already carries a depth (a reload). */
export function markStart(): void {
  if (historyDepth() === 0) window.history.replaceState({ depth: 0 }, '');
}

/** Pushes `path` unless it is already the current URL. Returns whether it moved. */
export function pushPath(path: string): boolean {
  if (window.location.pathname === path) return false;
  window.history.pushState({ depth: historyDepth() + 1 }, '', path);
  return true;
}
