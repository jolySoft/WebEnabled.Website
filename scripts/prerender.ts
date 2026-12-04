// Writes a prerendered HTML file for every route, and 404.html (ADR 0006).
// Runs after `vite build` and `vite build --ssr src/entry-server.ts`.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { outputFile, prerenderPage, type Page } from '../src/prerender.ts';

interface Server {
  paths: () => string[];
  page: (path: string) => Page;
}

const dist = new URL('../dist/', import.meta.url);
const server = (await import(
  new URL('../dist-server/entry-server.js', import.meta.url).href
)) as Server;
const template = await readFile(new URL('index.html', dist), 'utf8');

// Cloudflare Pages serves 404.html, with a 404 status, for any path with no file.
const files: [string, string][] = [
  ...server.paths().map((path): [string, string] => [path, outputFile(path)]),
  ['/404', '404.html'],
];
for (const [path, file] of files) {
  const target = new URL(file, dist);
  await mkdir(dirname(target.pathname), { recursive: true });
  await writeFile(target, prerenderPage(template, server.page(path)));
}
console.log(`Prerendered ${files.length} pages`);
