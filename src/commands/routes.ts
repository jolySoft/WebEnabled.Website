import type { Content } from '../content/types.ts';
import type { Known, Route } from './types.ts';

export function knownSlugs(content: Content): Known {
  return {
    services: content.services.map((s) => s.slug),
    clients: Object.fromEntries(
      content.clients.map((c) => [c.slug, c.projects.map((p) => p.slug)]),
    ),
    articles: content.articles.map((a) => a.slug),
  };
}

export function routeToPath(route: Route): string {
  switch (route.screen) {
    case 'home':
      return '/';
    case 'service':
      return `/services/${route.name}`;
    case 'client':
      return `/clients/${route.client}`;
    case 'project':
      return `/clients/${route.client}/${route.project}`;
    case 'article':
      return `/writing/${route.slug}`;
    default:
      return `/${route.screen}`;
  }
}

/** The command is the path without its leading slash, with the first slash as a space. */
export function routeToCommand(route: Route): string {
  const path = routeToPath(route);
  return path === '/' ? 'home' : path.slice(1).replace('/', ' ');
}

/** Screens whose path is a single word. */
const listScreens = ['about', 'services', 'clients', 'writing', 'contact', 'cv'] as const;
type ListScreen = (typeof listScreens)[number];
const isListScreen = (word: string): word is ListScreen =>
  (listScreens as readonly string[]).includes(word);

/** Screens that open in a tab rather than printing in the main terminal. */
const tabScreens: readonly Route['screen'][] = ['service', 'client', 'project', 'article'];

export function pathToRoute(path: string, known: Known): Route | undefined {
  if (!path.startsWith('/')) return undefined;
  const parts = path.toLowerCase().replace(/\/$/, '').split('/').slice(1);
  if (parts.length === 0) return { screen: 'home' };
  const [first = '', second, third, ...rest] = parts;
  if (rest.length > 0) return undefined;

  if (second === undefined) {
    return isListScreen(first) ? { screen: first } : undefined;
  }
  if (first === 'services' && third === undefined && known.services.includes(second)) {
    return { screen: 'service', name: second };
  }
  if (first === 'writing' && third === undefined && known.articles.includes(second)) {
    return { screen: 'article', slug: second };
  }
  if (first === 'clients') {
    // Own keys only: `constructor` or `__proto__` are not clients.
    const projects = Object.hasOwn(known.clients, second) ? known.clients[second] : undefined;
    if (!projects) return undefined;
    if (third === undefined) return { screen: 'client', client: second };
    if (projects.includes(third)) return { screen: 'project', client: second, project: third };
  }
  return undefined;
}

/** Lists print in the main terminal; a single item opens in a tab (SPEC §3, §4). */
export function placement(route: Route): 'main' | 'tab' {
  return tabScreens.includes(route.screen) ? 'tab' : 'main';
}
