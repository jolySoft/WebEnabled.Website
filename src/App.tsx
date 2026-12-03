import type { Content } from './content/types.ts';
import { Terminal } from './terminal/Terminal.tsx';

export function App({ content }: { content: Content }) {
  return <Terminal content={content} />;
}
