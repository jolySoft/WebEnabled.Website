import { renderToString } from 'react-dom/server';
import { Root } from './App.tsx';
import { allRoutes, knownSlugs, pathToRoute, routeToPath, titleFor } from './commands/routes.ts';
import type { Content } from './content/types.ts';
import type { Page } from './prerender.ts';

/** Renders the app for any path, without a browser (ADR 0006). */
export function createRenderer(content: Content): {
  paths: () => string[];
  page: (path: string) => Page;
} {
  const known = knownSlugs(content);
  return {
    paths: () => allRoutes(known).map(routeToPath),
    page: (path) => ({
      path,
      title: titleFor(pathToRoute(path, known)),
      html: renderToString(<Root content={content} path={path} />),
    }),
  };
}
