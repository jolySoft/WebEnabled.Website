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

/** What the site records in each history entry it pushes. */
interface Recorded {
  depth?: number;
  /** The scrollback entry the URL showed, to come back to it. */
  entry?: number;
}

const recorded = (key: keyof Recorded): number | undefined => {
  const value = (window.history.state as Recorded | null)?.[key];
  return typeof value === 'number' ? value : undefined;
};
const recordedDepth = () => recorded('depth');

function historyDepth(): number {
  return recordedDepth() ?? lastDepth;
}

/**
 * Keeps the URL and the title in step with the terminal. `onLand` runs when
 * browser back or forward lands on a different path; pass a stable callback.
 */
export function useUrl(
  known: Known,
  start: string,
  onLand: (path: string, entry: number | undefined) => void,
) {
  const current = useRef(canonicalPath(start, known));
  // The depth of the entry the terminal is showing.
  const here = useRef(0);

  const settle = useCallback(
    (path: string) => {
      current.current = path;
      here.current = historyDepth();
      document.title = titleFor(pathToRoute(path, known));
    },
    [known],
  );

  useEffect(() => {
    // Start of a visit (no depth yet) or a reload: fix the spelling, record the depth.
    const { search, hash } = window.location;
    lastDepth = recordedDepth() ?? 0;
    // The visit's first entry (id 0) shows the starting URL.
    window.history.replaceState(
      { depth: lastDepth, entry: 0 },
      '',
      current.current + search + hash,
    );
    settle(current.current);

    function onPopState() {
      const depth = recordedDepth();
      lastDepth = depth ?? lastDepth;
      const landed = canonicalPath(window.location.pathname, known);
      // Another of the site's entries, even at the same URL, is a real move; a
      // #hash entry at the same URL is not.
      const moved = landed !== current.current || (depth !== undefined && depth !== here.current);
      if (!moved) return;
      settle(landed);
      onLand(landed, recorded('entry'));
    }
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [known, onLand, settle]);

  /**
   * Swaps the current entry's URL for `path`, as switching tabs does, recording
   * the scrollback `entry` it shows.
   */
  const replace = useCallback(
    (path: string, entry?: number) => {
      if (path === current.current && entry === recorded('entry')) return;
      window.history.replaceState({ depth: historyDepth(), entry }, '', path);
      settle(path);
    },
    [settle],
  );

  /**
   * Pushes `path`, showing scrollback `entry`. At the current path it only
   * records the new entry: the screen printed again is the one to come back to.
   */
  const navigate = useCallback(
    (path: string, entry?: number) => {
      if (path === current.current) return replace(path, entry);
      lastDepth = historyDepth() + 1;
      window.history.pushState({ depth: lastDepth, entry }, '', path);
      settle(path);
    },
    [replace, settle],
  );

  const canGoBack = useCallback(() => historyDepth() > 0, []);

  return { navigate, replace, canGoBack };
}
