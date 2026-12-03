import { describe, expect, it } from 'vitest';
import type { Content } from '../content/types.ts';
import {
  allRoutes,
  canonicalPath,
  knownSlugs,
  pathToRoute,
  placement,
  resolve,
  routeToCommand,
  routeToPath,
  titleFor,
} from './routes.ts';
import type { Known, Route } from './types.ts';

const known: Known = {
  services: ['agile', 'engineering'],
  clients: { acme: ['billing-rebuild'], globex: [] },
  articles: ['on-teams'],
};

// Every row of the SPEC §4 table that has a URL: route, path, command, where it renders.
const table: [Route, string, string, 'main' | 'tab'][] = [
  [{ screen: 'home' }, '/', 'home', 'main'],
  [{ screen: 'about' }, '/about', 'about', 'main'],
  [{ screen: 'services' }, '/services', 'services', 'main'],
  [{ screen: 'service', name: 'agile' }, '/services/agile', 'services agile', 'tab'],
  [{ screen: 'clients' }, '/clients', 'clients', 'main'],
  [{ screen: 'client', client: 'acme' }, '/clients/acme', 'clients acme', 'tab'],
  [
    { screen: 'project', client: 'acme', project: 'billing-rebuild' },
    '/clients/acme/billing-rebuild',
    'clients acme/billing-rebuild',
    'tab',
  ],
  [{ screen: 'writing' }, '/writing', 'writing', 'main'],
  [{ screen: 'article', slug: 'on-teams' }, '/writing/on-teams', 'writing on-teams', 'tab'],
  [{ screen: 'contact' }, '/contact', 'contact', 'main'],
  [{ screen: 'cv' }, '/cv', 'cv', 'main'],
];

describe('routes', () => {
  it.each(table)('%o is %s, typed as "%s", shown in the %s', (route, path, command, where) => {
    expect(routeToPath(route)).toBe(path);
    expect(pathToRoute(path, known)).toEqual(route);
    expect(routeToCommand(route)).toBe(command);
    expect(placement(route)).toBe(where);
  });

  it('ignores a trailing slash and letter case in paths', () => {
    expect(pathToRoute('/About/', known)).toEqual({ screen: 'about' });
    expect(pathToRoute('/clients/ACME/', known)).toEqual({ screen: 'client', client: 'acme' });
  });

  it.each([
    '',
    'about',
    '/nope',
    '/about/extra',
    '/services/dancing',
    '/clients/initech',
    '/clients/constructor',
    '/clients/__proto__',
    '/clients/globex/billing-rebuild',
    '/clients/acme/billing-rebuild/more',
    '/clients//billing-rebuild',
    '/writing/missing',
    '/cv.pdf',
  ])('maps %j to nothing', (path) => {
    expect(pathToRoute(path, known)).toBeUndefined();
  });
});

describe('knownSlugs', () => {
  it('takes the slugs from the content', () => {
    const content = {
      services: [{ slug: 'agile' }],
      clients: [{ slug: 'acme', projects: [{ slug: 'billing-rebuild' }] }],
      articles: [{ slug: 'on-teams' }],
    } as unknown as Content;

    expect(knownSlugs(content)).toEqual({
      services: ['agile'],
      clients: { acme: ['billing-rebuild'] },
      articles: ['on-teams'],
    });
  });
});

describe('allRoutes', () => {
  it('lists every screen the known slugs allow, each mapping to a path and back', () => {
    const routes = allRoutes(known);

    expect(routes).toEqual(expect.arrayContaining(table.map(([route]) => route)));
    // The table names one service and one client; `engineering` and `globex` are the other two.
    expect(routes).toHaveLength(table.length + 2);
    for (const route of routes) expect(pathToRoute(routeToPath(route), known)).toEqual(route);
  });
});

describe('titleFor', () => {
  it.each([
    ['/', 'Web3nabled'],
    ['/about', 'about · Web3nabled'],
    ['/clients/acme', 'acme · clients · Web3nabled'],
    ['/clients/acme/billing-rebuild', 'billing-rebuild · acme · clients · Web3nabled'],
    ['/services/agile', 'agile · services · Web3nabled'],
    ['/nope', 'Web3nabled'],
  ])('titles %s "%s"', (path, title) => {
    expect(titleFor(pathToRoute(path, known))).toBe(title);
  });
});

describe('canonicalPath', () => {
  it.each([
    ['/', '/'],
    ['/About/', '/about'],
    ['/clients/ACME', '/clients/acme'],
    ['/nope/', '/nope'],
    // A leading // would make history treat the rest as another host.
    ['//nope', '/nope'],
    ['///', '/'],
  ])('spells %s as %s', (path, canonical) => {
    expect(canonicalPath(path, known)).toBe(canonical);
  });
});

describe('resolve', () => {
  const site = {
    services: [{ slug: 'agile' }],
    clients: [{ slug: 'acme', projects: [{ slug: 'billing-rebuild' }] }],
    articles: [{ slug: 'on-teams' }],
  } as unknown as Content;

  it('finds the content a tab route shows', () => {
    expect(resolve({ screen: 'service', name: 'agile' }, site)).toEqual({
      kind: 'service',
      service: { slug: 'agile' },
    });
    expect(
      resolve({ screen: 'project', client: 'acme', project: 'billing-rebuild' }, site),
    ).toEqual({
      kind: 'project',
      project: { slug: 'billing-rebuild' },
      client: site.clients[0],
    });
    expect(resolve({ screen: 'article', slug: 'on-teams' }, site)).toEqual({
      kind: 'article',
      article: { slug: 'on-teams' },
    });
  });

  it('finds nothing for missing content or other routes', () => {
    expect(resolve({ screen: 'client', client: 'initech' }, site)).toBeUndefined();
    expect(resolve({ screen: 'project', client: 'acme', project: 'nope' }, site)).toBeUndefined();
    expect(resolve({ screen: 'about' }, site)).toBeUndefined();
  });
});
