import { StrictMode } from 'react';
import type { Content } from './content/types.ts';
import { Terminal } from './terminal/Terminal.tsx';

/** `path` is the URL the app starts at: the browser's, or the route being prerendered. */
export function App({ content, path }: { content: Content; path: string }) {
  return <Terminal content={content} path={path} />;
}

/** The whole tree, the same for the browser and prerendering, so hydration matches. */
export function Root({ content, path }: { content: Content; path: string }) {
  return (
    <StrictMode>
      <App content={content} path={path} />
    </StrictMode>
  );
}
