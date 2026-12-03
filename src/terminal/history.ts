import { useCallback, useEffect, useRef } from 'react';
import { canonicalPath, pathToRoute, titleFor } from '../commands/routes.ts';
import type { Known } from '../commands/types.ts';

/**
 * The URL layer (SPEC §4, ADR 0004). Each history entry the site pushes records
 * its depth in this visit, so `back` on the first page doesn't leave the site.
 * Entries it didn't push (a #hash link) carry no depth and count as the last
 * depth seen.
 */
let lastDepth = 0;

function recordedDepth(): number | undefined {
  const depth = (window.history.state as { depth?: number } | null)?.depth;
  return typeof depth === 'number' ? depth : undefined;
}

function historyDepth(): number {
  return recordedDepth() ?? lastDepth;
}

/**
 * Keeps the URL and the title in step with the terminal. `onLand` runs when
 * browser back or forward lands on a different path; pass a stable callback.
 */
export function useUrl(known: Known, onLand: (path: string) => void) {
  const current = useRef(canonicalPath(window.location.pathname, known));

  useEffect(() => {
    // Start of a visit (no depth yet) or a reload: fix the spelling, record the depth.
    const { search, hash } = window.location;
    lastDepth = recordedDepth() ?? 0;
    window.history.replaceState({ depth: lastDepth }, '', current.current + search + hash);
    document.title = titleFor(pathToRoute(current.current, known));

    function onPopState() {
      lastDepth = historyDepth();
      const landed = canonicalPath(window.location.pathname, known);
      if (landed === current.current) return; // only the #hash changed
      current.current = landed;
      document.title = titleFor(pathToRoute(landed, known));
      onLand(landed);
    }
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [known, onLand]);

  /** Pushes `path` unless it is already the current one, and retitles the page. */
  const navigate = useCallback(
    (path: string) => {
      if (path === current.current) return;
      lastDepth = historyDepth() + 1;
      window.history.pushState({ depth: lastDepth }, '', path);
      current.current = path;
      document.title = titleFor(pathToRoute(path, known));
    },
    [known],
  );

  /** Swaps the current entry's URL for `path`, as switching tabs does. */
  const replace = useCallback(
    (path: string) => {
      if (path === current.current) return;
      window.history.replaceState({ depth: historyDepth() }, '', path);
      current.current = path;
      document.title = titleFor(pathToRoute(path, known));
    },
    [known],
  );

  const canGoBack = useCallback(() => historyDepth() > 0, []);

  return { navigate, replace, canGoBack };
}
