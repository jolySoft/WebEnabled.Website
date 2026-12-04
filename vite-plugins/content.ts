import { access, glob, readFile } from 'node:fs/promises';
import { join, sep } from 'node:path';
import type { Plugin } from 'vite';
import { loadContent, type ContentFiles } from '../src/content/loadContent.ts';

/** The CV for `cv --download`, served at /cv.pdf when it is in the content folder. */
const cvPdf = 'cv.pdf';
const exists = (path: string) =>
  access(path).then(
    () => true,
    () => false,
  );

/**
 * The Markdown and text files under `dir`, keyed by their `/`-separated relative
 * path. cv.pdf is noted with empty text: its bytes go to the build, not the content.
 */
export async function readContentFiles(dir: string): Promise<ContentFiles> {
  const paths: string[] = [];
  for await (const path of glob('**/*.{md,txt}', { cwd: dir })) paths.push(path);
  const texts = await Promise.all(paths.map((path) => readFile(join(dir, path), 'utf8')));
  const files = Object.fromEntries(
    paths.map((path, i) => [path.split(sep).join('/'), texts[i] ?? '']),
  );
  if (await exists(join(dir, cvPdf))) files[cvPdf] = '';
  return files;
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
    // The browser build carries cv.pdf; the prerender's server build doesn't need it.
    async generateBundle() {
      const pdf = join(dir, cvPdf);
      if (this.environment.config.consumer === 'client' && (await exists(pdf))) {
        this.emitFile({ type: 'asset', fileName: cvPdf, source: await readFile(pdf) });
      }
    },
    configureServer(server) {
      server.middlewares.use(`/${cvPdf}`, (_req, res, next) => {
        // Returned, so a caller can wait for the response.
        return readFile(join(dir, cvPdf)).then((pdf) => {
          res.setHeader('Content-Type', 'application/pdf');
          res.end(pdf);
        }, next);
      });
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
