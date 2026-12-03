import type { Plugin } from 'vite';
import type { ContentFiles } from '../src/content/loadContent.ts';

export async function readContentFiles(_dir: string): Promise<ContentFiles> {
  return {};
}

export function contentPlugin(_dir: string): Plugin {
  return { name: 'web3nabled-content' };
}
