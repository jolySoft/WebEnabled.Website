import { routeToPath } from '../commands/routes.ts';
import type { Route } from '../commands/types.ts';
import type { Printed } from './session.ts';

/** A tab other than tab 1: one screen, identified by its URL path (SPEC §3). */
export interface Tab {
  path: string;
  label: string;
  /** What was typed (or the URL's command), echoed above the screen. */
  input: string;
  command: Printed;
}

/** Open tabs and which is active, numbered as on screen: tab 1 is the main terminal. */
export interface TabState {
  tabs: Tab[];
  active: number;
  /** The URL of tab 1: the last screen printed in the main terminal. */
  mainPath: string;
}

export function startTabs(mainPath: string): TabState {
  return { tabs: [], active: 1, mainPath };
}

/** The last path segment for clients, projects and articles; `services/agile` for services. */
export function tabLabel(route: Route): string {
  const path = routeToPath(route);
  return route.screen === 'service' ? path.slice(1) : (path.split('/').at(-1) ?? '');
}

/** Focuses the tab for `tab.path` if one is open; otherwise adds it and focuses it. */
export function openTab(state: TabState, tab: Tab): TabState {
  const index = state.tabs.findIndex((open) => open.path === tab.path);
  if (index >= 0) return { ...state, active: index + 2 };
  return { ...state, tabs: [...state.tabs, tab], active: state.tabs.length + 2 };
}

/** Focuses tab `n`, or returns undefined when there is no such tab. */
export function focusTab(state: TabState, n: number): TabState | undefined {
  return n >= 1 && n <= state.tabs.length + 1 ? { ...state, active: n } : undefined;
}

/** Focuses tab 1, now showing the screen at `path`. */
export function showMain(state: TabState, path: string): TabState {
  return { ...state, active: 1, mainPath: path };
}

/** The active tab, unless it is tab 1. */
export function activeTab(state: TabState): Tab | undefined {
  return state.active > 1 ? state.tabs[state.active - 2] : undefined;
}

/** The URL of the active tab. */
export function activePath(state: TabState): string {
  return activeTab(state)?.path ?? state.mainPath;
}

/**
 * Closes tab `n`. Closing the active tab focuses its left neighbour; otherwise
 * the active tab stays focused. Tab 1 never closes.
 */
export function closeTab(state: TabState, n: number): TabState {
  if (n < 2 || n > state.tabs.length + 1) return state;
  const tabs = state.tabs.filter((_, i) => i !== n - 2);
  return { ...state, tabs, active: n <= state.active ? state.active - 1 : state.active };
}

/** The tab for a screen opened by typing `input` (or by its URL). */
export function tabFor(route: Route, input: string): Tab {
  return {
    path: routeToPath(route),
    label: tabLabel(route),
    input,
    command: { kind: 'show', route },
  };
}
