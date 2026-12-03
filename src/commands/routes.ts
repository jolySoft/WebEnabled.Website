import type { Content } from '../content/types.ts';
import type { Known, Route } from './types.ts';

export function knownSlugs(_content: Content): Known {
  return { services: [], clients: {}, articles: [] };
}

export function routeToPath(_route: Route): string {
  return '';
}

export function routeToCommand(_route: Route): string {
  return '';
}

export function pathToRoute(_path: string, _known: Known): Route | undefined {
  return undefined;
}

export function placement(_route: Route): 'main' | 'tab' {
  return 'main';
}
