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

/**
 * A command is its path without the leading slash, with the first slash as a
 * space; `home` is `/` (SPEC §4). Typed spaces may stand in for every slash.
 */
export function commandToPath(command: string): string {
  return command === 'home' ? '/' : `/${command.replaceAll(' ', '/')}`;
}

export function pathToCommand(path: string): string {
  return path === '/' ? 'home' : path.slice(1).replace('/', ' ');
}

export function routeToCommand(route: Route): string {
  return pathToCommand(routeToPath(route));
}

/** Every screen the known slugs allow, in the order of the SPEC §4 table. */
export function allRoutes(known: Known): Route[] {
  return [
    { screen: 'home' },
    { screen: 'about' },
    { screen: 'services' },
    ...known.services.map((name): Route => ({ screen: 'service', name })),
    { screen: 'clients' },
    ...Object.entries(known.clients).flatMap(([client, projects]): Route[] => [
      { screen: 'client', client },
      ...projects.map((project): Route => ({ screen: 'project', client, project })),
    ]),
    { screen: 'writing' },
    ...known.articles.map((slug): Route => ({ screen: 'article', slug })),
    { screen: 'contact' },
    { screen: 'cv' },
  ];
}

/** Screens whose path is a single word. */
const listScreens = ['about', 'services', 'clients', 'writing', 'contact', 'cv'] as const;
type ListScreen = (typeof listScreens)[number];
const isListScreen = (word: string): word is ListScreen =>
  (listScreens as readonly string[]).includes(word);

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

/** One-word paths print in the main terminal; deeper ones open a tab (SPEC §3, §4). */
export function placement(route: Route): 'main' | 'tab' {
  return routeToPath(route).split('/').length > 2 ? 'tab' : 'main';
}

/** The path's segments, most specific first: `acme · clients · Web3nabled` (SPEC §4). */
export function titleFor(route: Route | undefined): string {
  const segments = route ? routeToPath(route).split('/').filter(Boolean) : [];
  return [...segments.reverse(), 'Web3nabled'].join(' · ');
}

/** A screen's own spelling of its path (`/About/` is `/about`); other paths are tidied. */
export function canonicalPath(path: string, known: Known): string {
  // Repeated slashes collapse: a leading // would read as another host.
  const clean = `/${path.replace(/^\/+|\/+$/g, '')}`;
  const route = pathToRoute(clean, known);
  return route ? routeToPath(route) : clean;
}

export function resolve(_route: Route, _content: Content): unknown {
  return undefined;
}
