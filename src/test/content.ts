import type { Content } from '../content/types.ts';

/** Content with nothing in it, plus any fields a test sets. Never the real content. */
export function contentWith(fields: Partial<Content> = {}): Content {
  return {
    home: undefined,
    about: undefined,
    cv: undefined,
    contact: undefined,
    help: undefined,
    lists: undefined,
    cvPdf: false,
    services: [],
    clients: [],
    articles: [],
    ...fields,
  };
}
