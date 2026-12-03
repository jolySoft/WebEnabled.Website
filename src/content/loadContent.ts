import type { Content } from './types.ts';

/** Content files keyed by their path relative to the content folder, using `/`. */
export type ContentFiles = Record<string, string>;

export function loadContent(_files: ContentFiles): Content {
  return {
    home: undefined,
    about: undefined,
    cv: undefined,
    contact: undefined,
    services: [],
    clients: [],
    articles: [],
  };
}
