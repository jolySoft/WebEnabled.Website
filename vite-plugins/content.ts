import { readdir, readFile } from 'node:fs/promises';
import { join, sep } from 'node:path';
import type { Plugin } from 'vite';
import { loadContent, type ContentFiles } from '../src/content/loadContent.ts';

/** The Markdown and text files under `dir`, keyed by their `/`-separated relative path. */
export async function readContentFiles(dir: string): Promise<ContentFiles> {
  const entries = await readdir(dir, { recursive: true, withFileTypes: true });
  const files: ContentFiles = {};
  for (const entry of entries) {
    if (!entry.isFile() || !/\.(md|txt)$/.test(entry.name)) continue;
    const path = join(entry.parentPath, entry.name);
    files[
      path
        .slice(dir.length + 1)
        .split(sep)
        .join('/')
    ] = await readFile(path, 'utf8');
  }
  return files;
}

const moduleId = 'virtual:content';
const resolvedId = `\0${moduleId}`;

/**
 * Reads the content folder at build time. `import content from 'virtual:content'`
 * gives the app the loaded Content; invalid content fails the build at start.
 */
export function contentPlugin(dir: string): Plugin {
  return {
    name: 'web3nabled-content',
    async buildStart() {
      loadContent(await readContentFiles(dir));
    },
    resolveId(source) {
      return source === moduleId ? resolvedId : undefined;
    },
    async load(id) {
      if (id !== resolvedId) return undefined;
      const files = await readContentFiles(dir);
      for (const path of Object.keys(files)) this.addWatchFile(join(dir, path));
      return `export default ${JSON.stringify(loadContent(files))};`;
    },
  };
}
