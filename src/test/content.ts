import type { Content } from '../content/types.ts';

/** Content with nothing in it, plus any fields a test sets. Never the real content. */
export function contentWith(fields: Partial<Content> = {}): Content {
  return {
    home: undefined,
    about: undefined,
    cv: undefined,
    contact: undefined,
    help: undefined,
    services: [],
    clients: [],
    articles: [],
    ...fields,
  };
}
