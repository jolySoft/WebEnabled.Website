import { glob, readFile } from 'node:fs/promises';
import { join, sep } from 'node:path';
import type { Plugin } from 'vite';
import { loadContent, type ContentFiles } from '../src/content/loadContent.ts';

/** The Markdown and text files under `dir`, keyed by their `/`-separated relative path. */
export async function readContentFiles(dir: string): Promise<ContentFiles> {
  const paths: string[] = [];
  for await (const path of glob('**/*.{md,txt}', { cwd: dir })) paths.push(path);
  const texts = await Promise.all(paths.map((path) => readFile(join(dir, path), 'utf8')));
  return Object.fromEntries(paths.map((path, i) => [path.split(sep).join('/'), texts[i] ?? '']));
}

const moduleId = 'virtual:content';
const resolvedId = `\0${moduleId}`;

/**
 * Reads the content folder at build time. `import content from 'virtual:content'`
 * gives the app the loaded Content; invalid content fails the build at start.
 */
export function contentPlugin(dir: string): Plugin {
  // The folder is read and checked once per build, and again after a content file changes.
  let module: Promise<{ code: string; files: string[] }> | undefined;
  const build = async () => {
    const files = await readContentFiles(dir);
    return {
      code: `export default ${JSON.stringify(loadContent(files))};`,
      files: Object.keys(files).map((path) => join(dir, path)),
    };
  };

  return {
    name: 'web3nabled-content',
    async buildStart() {
      module = build();
      await module;
    },
    watchChange() {
      module = undefined;
    },
    resolveId(source) {
      return source === moduleId ? resolvedId : undefined;
    },
    async load(id) {
      if (id !== resolvedId) return undefined;
      module ??= build();
      const { code, files } = await module;
      for (const file of files) this.addWatchFile(file);
      return code;
    },
  };
}
