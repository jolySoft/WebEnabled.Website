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

export function tabLabel(_route: Route): string {
  return '';
}

export function openTab(state: TabState, _tab: Tab): TabState {
  return state;
}

export function focusTab(_state: TabState, _n: number): TabState | undefined {
  return undefined;
}

export function closeActive(state: TabState): TabState {
  return state;
}

export function showMain(state: TabState, _path: string): TabState {
  return state;
}

export function activePath(_state: TabState): string {
  return '';
}
