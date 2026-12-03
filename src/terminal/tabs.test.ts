import { describe, expect, it } from 'vitest';
import type { Route } from '../commands/types.ts';
import {
  activePath,
  closeActive,
  closeTab,
  focusTab,
  openTab,
  showMain,
  startTabs,
  tabLabel,
  type Tab,
} from './tabs.ts';

const tab = (path: string, label = path.split('/').at(-1) ?? ''): Tab => ({
  path,
  label,
  input: path.slice(1),
  command: { kind: 'help' },
});
const acme = tab('/clients/acme');
const globex = tab('/clients/globex');
const agile = tab('/services/agile', 'services/agile');

describe('tabLabel', () => {
  it.each<[Route, string]>([
    [{ screen: 'client', client: 'acme' }, 'acme'],
    [{ screen: 'project', client: 'acme', project: 'billing-rebuild' }, 'billing-rebuild'],
    [{ screen: 'service', name: 'agile' }, 'services/agile'],
    [{ screen: 'article', slug: 'on-teams' }, 'on-teams'],
  ])('labels %o "%s"', (route, label) => {
    expect(tabLabel(route)).toBe(label);
  });
});

describe('tab state', () => {
  it('starts with only tab 1, the main terminal, at its path', () => {
    const state = startTabs('/about');

    expect(state).toEqual({ tabs: [], active: 1, mainPath: '/about' });
    expect(activePath(state)).toBe('/about');
  });

  it('opens a tab and focuses it, or focuses the tab already open for that path', () => {
    const two = openTab(startTabs('/'), acme);
    expect(two).toEqual({ tabs: [acme], active: 2, mainPath: '/' });

    const three = openTab(two, globex);
    expect(three.active).toBe(3);
    expect(activePath(three)).toBe('/clients/globex');

    const again = openTab(three, { ...acme, input: 'clients ACME' });
    expect(again.tabs).toEqual([acme, globex]);
    expect(again.active).toBe(2);
  });

  it('focuses a tab by number, or says there is none', () => {
    const state = openTab(openTab(startTabs('/'), acme), globex);

    expect(focusTab(state, 1)?.active).toBe(1);
    expect(focusTab(state, 2)?.active).toBe(2);
    expect(focusTab(state, 4)).toBeUndefined();
  });

  it('closes the active tab and focuses its left neighbour', () => {
    const state = openTab(openTab(openTab(startTabs('/'), acme), globex), agile);
    const middle = focusTab(state, 3);
    if (!middle) throw new Error('tab 3 should exist');

    const closed = closeActive(middle);

    expect(closed.tabs).toEqual([acme, agile]);
    expect(closed.active).toBe(2);
    expect(closeActive(closeActive(closed)).active).toBe(1);
  });

  it('never closes tab 1', () => {
    const state = openTab(startTabs('/'), acme);
    const main = focusTab(state, 1);
    if (!main) throw new Error('tab 1 always exists');

    expect(closeActive(main)).toEqual(main);
  });

  it('shows the main terminal at a new path', () => {
    const state = openTab(startTabs('/'), acme);

    expect(showMain(state, '/about')).toEqual({ tabs: [acme], active: 1, mainPath: '/about' });
  });
});

describe('closeTab', () => {
  const three = openTab(openTab(openTab(startTabs('/'), acme), globex), agile);

  it('closes the active tab like closeActive', () => {
    expect(closeTab(three, 4)).toEqual(closeActive(three));
  });

  it('closes another tab and keeps the same tab focused', () => {
    const closed = closeTab(three, 2);

    expect(closed.tabs).toEqual([globex, agile]);
    expect(activePath(closed)).toBe('/services/agile');
    expect(closeTab(focusTab(three, 2) ?? three, 4).active).toBe(2);
  });

  it('ignores tab 1 and tabs that are not open', () => {
    expect(closeTab(three, 1)).toBe(three);
    expect(closeTab(three, 9)).toBe(three);
  });
});
