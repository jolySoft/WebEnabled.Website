import type { Content } from './content/types.ts';
import { Terminal } from './terminal/Terminal.tsx';

/** `path` is the URL the app starts at: the browser's, or the route being prerendered. */
export function App({ content, path }: { content: Content; path: string }) {
  return <Terminal content={content} path={path} />;
}
