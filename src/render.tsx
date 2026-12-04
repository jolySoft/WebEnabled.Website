import type { Content } from './content/types.ts';
import type { Page } from './prerender.ts';

export function createRenderer(_content: Content): {
  paths: () => string[];
  page: (path: string) => Page;
} {
  return { paths: () => [], page: (path) => ({ path, title: '', html: '' }) };
}
