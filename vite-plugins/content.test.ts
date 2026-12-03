// @vitest-environment node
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
  it('reads the Markdown and text files under a folder, keyed by relative path', async () => {
    const files = await readContentFiles(fixture('valid'));

    expect(Object.keys(files).sort()).toEqual([
      'clients/_example/index.md',
      'clients/acme/index.md',
      'clients/acme/logo.txt',
      'home.md',
      'services/agile.md',
    ]);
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

  it('fails the build on invalid content, before anything imports it', async () => {
    const plugin = contentPlugin(fixture('invalid'));

    await expect(call(plugin, 'buildStart')).rejects.toThrow(
      'services/agile.md: missing "summary"',
    );
  });
});
