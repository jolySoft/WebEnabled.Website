// @vitest-environment node
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';
import { describe, expect, it } from 'vitest';
import { contentPlugin, readContentFiles } from './content.ts';

const fixture = (name: string) => fileURLToPath(new URL(`fixtures/${name}`, import.meta.url));

// Calls a plugin hook the way Vite does, with a minimal plugin context.
type Hook = (this: unknown, ...args: unknown[]) => unknown;
const watched: string[] = [];
const context = { addWatchFile: (file: string) => watched.push(file) };
const call = (plugin: Plugin, hook: 'buildStart' | 'resolveId' | 'load', ...args: unknown[]) =>
  (plugin[hook] as Hook).call(context, ...args);

describe('readContentFiles', () => {
  it('reads the Markdown and text files under a folder, keyed by relative path, and notes cv.pdf', async () => {
    const files = await readContentFiles(fixture('valid'));

    expect(Object.keys(files).sort()).toEqual([
      'clients/_example/index.md',
      'clients/acme/index.md',
      'clients/acme/logo.txt',
      'cv.pdf',
      'home.md',
      'services/agile.md',
    ]);
    // The PDF is only noted: its bytes go to the build, not into the content.
    expect(files['cv.pdf']).toBe('');
    expect(files['clients/acme/logo.txt']).toBe('ACME\n');
  });

  it('accepts a folder path with a trailing separator', async () => {
    const files = await readContentFiles(`${fixture('valid')}/`);

    expect(Object.keys(files)).toContain('home.md');
  });
});

describe('contentPlugin', () => {
  it('serves the loaded content as the virtual:content module', async () => {
    const plugin = contentPlugin(fixture('valid'));

    const id = call(plugin, 'resolveId', 'virtual:content');
    expect(id).toEqual(expect.any(String));
    expect(call(plugin, 'resolveId', 'something-else')).toBeUndefined();

    const code = (await call(plugin, 'load', id)) as string;
    const content = JSON.parse(code.replace(/^export default /, '').replace(/;\s*$/, ''));
    expect(content.home).toEqual({ tagline: 'Fixture tagline.', commands: [] });
    expect(content.services.map((s: { slug: string }) => s.slug)).toEqual(['agile']);
    expect(content.clients[0].logo).toBe('ACME');
    expect(await call(plugin, 'load', 'other-id')).toBeUndefined();
  });

  it('watches the content files, so the dev server reloads when they change', async () => {
    watched.length = 0;
    const plugin = contentPlugin(fixture('valid'));

    await call(plugin, 'load', call(plugin, 'resolveId', 'virtual:content'));

    expect(watched).toContain(fixture('valid/home.md'));
  });

  it('copies cv.pdf into the browser build, and not the server build', async () => {
    const emitted: { fileName: string; source: Uint8Array }[] = [];
    const build = (consumer: string, dir = fixture('valid')) =>
      (contentPlugin(dir).generateBundle as Hook).call({
        environment: { config: { consumer } },
        emitFile: (file: { fileName: string; source: Uint8Array }) => emitted.push(file),
      });

    await build('client');
    await build('server');
    await build('client', fixture('invalid'));

    expect(emitted.map((file) => file.fileName)).toEqual(['cv.pdf']);
    expect(Buffer.from(emitted[0]?.source ?? []).toString('latin1')).toMatch(/^%PDF/);
  });

  it('serves cv.pdf from the content folder in development', async () => {
    let middleware: ((req: unknown, res: unknown, next: () => void) => unknown) | undefined;
    (contentPlugin(fixture('valid')).configureServer as Hook).call(context, {
      middlewares: {
        use: (path: string, fn: typeof middleware) => path === '/cv.pdf' && (middleware = fn),
      },
    });
    const headers: Record<string, string> = {};
    let body: Buffer | undefined;
    await middleware?.(
      { method: 'GET' },
      {
        setHeader: (name: string, value: string) => (headers[name] = value),
        end: (data: Buffer) => (body = data),
      },
      () => {},
    );

    expect(headers['Content-Type']).toBe('application/pdf');
    expect(body?.toString('latin1')).toMatch(/^%PDF/);
  });

  it('passes /cv.pdf on in development when there is no cv.pdf, or the method is not GET', async () => {
    const serve = (dir: string, method: string) => {
      let middleware:
        ((req: unknown, res: unknown, next: (error?: unknown) => void) => unknown) | undefined;
      (contentPlugin(dir).configureServer as Hook).call(context, {
        middlewares: { use: (_path: string, fn: typeof middleware) => (middleware = fn) },
      });
      return new Promise<unknown[]>((resolve) => {
        void middleware?.(
          { method },
          { setHeader: () => {}, end: () => resolve(['served']) },
          (...args) => resolve(['next', ...args]),
        );
      });
    };

    expect(await serve(fixture('invalid'), 'GET')).toEqual(['next']);
    expect(await serve(fixture('valid'), 'POST')).toEqual(['next']);
    expect(await serve(fixture('valid'), 'HEAD')).toEqual(['served']);
  });

  it('watches for a cv.pdf that is added later', async () => {
    watched.length = 0;
    const dir = await mkdtemp(join(tmpdir(), 'content-'));
    await writeFile(join(dir, 'home.md'), '---\ntagline: Hi.\n---\n');
    const plugin = contentPlugin(dir);

    await call(plugin, 'load', call(plugin, 'resolveId', 'virtual:content'));

    expect(watched).toContain(join(dir, 'cv.pdf'));
  });

  it('fails the build on invalid content, before anything imports it', async () => {
    const plugin = contentPlugin(fixture('invalid'));

    await expect(call(plugin, 'buildStart')).rejects.toThrow(
      'services/agile.md: missing "summary"',
    );
  });
});
