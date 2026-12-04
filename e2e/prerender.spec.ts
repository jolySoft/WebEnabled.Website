import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import { allRoutes, knownSlugs, routeToPath, titleFor } from '../src/commands/routes.ts';
import type { Route } from '../src/commands/types.ts';
import { loadContent } from '../src/content/loadContent.ts';
import { outputFile } from '../src/prerender.ts';
import { readContentFiles } from '../vite-plugins/content.ts';
import { open } from './helpers.ts';

const content = loadContent(
  await readContentFiles(fileURLToPath(new URL('../design_assets/content', import.meta.url))),
);
const dist = (file: string) => new URL(`../dist/${file}`, import.meta.url);

const entities: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
};

/**
 * The first words of some rendered Markdown, as a visitor reads them: block
 * tags separate words, inline tags don't, and entities are decoded.
 */
function firstWords(html: string, count = 5): string {
  const text = html
    .replace(/<\/(p|h[1-6]|li|ul|ol|div|blockquote|pre|table|tr|td|th)>|<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, decimal: string) => String.fromCodePoint(Number(decimal)))
    .replace(/&([a-z]+);/gi, (entity, name: string) => entities[name] ?? entity);
  return text.split(/\s+/).filter(Boolean).slice(0, count).join(' ');
}

/** What each route's screen must show, taken from the content it renders. */
function shows(route: Route): string[] {
  return expected(route).filter((text) => text !== '');
}

function expected(route: Route): string[] {
  switch (route.screen) {
    case 'home':
      return [content.home?.tagline ?? ''];
    case 'about':
      return [firstWords(content.about?.html ?? '')];
    case 'cv':
      return [firstWords(content.cv?.html ?? '')];
    case 'contact':
      return [content.contact?.links[0]?.text ?? ''];
    case 'services':
      return [content.services[0]?.summary ?? ''];
    case 'clients':
      return [content.clients[0]?.name ?? ''];
    case 'writing':
      return [content.articles[0]?.title ?? content.lists?.writing.empty ?? ''];
    case 'service': {
      const service = content.services.find((s) => s.slug === route.name);
      return [service?.name ?? '', firstWords(service?.html ?? '')];
    }
    case 'client': {
      const client = content.clients.find((c) => c.slug === route.client);
      return [client?.name ?? '', firstWords(client?.html ?? '')];
    }
    case 'project': {
      const project = content.clients
        .find((c) => c.slug === route.client)
        ?.projects.find((p) => p.slug === route.project);
      const { problem, whatIDid, outcome } = project?.sections ?? {};
      return [project?.title ?? '', firstWords(problem ?? whatIDid ?? outcome ?? '')];
    }
    case 'article': {
      const article = content.articles.find((a) => a.slug === route.slug);
      return [article?.title ?? '', firstWords(article?.html ?? '')];
    }
  }
}

// Every route the content generates, not a sample, so new content is covered too.
const routes = allRoutes(knownSlugs(content)).map((route) => ({
  route,
  path: routeToPath(route),
  shows: shows(route),
}));
// One route of each kind, for the slower hydration check.
const oneOfEachKind = [...new Map(routes.map((r) => [r.route.screen, r])).values()];

test('every route has something from its content to look for', () => {
  expect(routes.filter((r) => r.shows.length === 0).map((r) => r.path)).toEqual([]);
});

test.describe('with JavaScript disabled', () => {
  test.use({ javaScriptEnabled: false });

  // One test per route, so one broken page doesn't hide the rest.
  for (const { path, shows: texts } of routes) {
    test(`${path} shows its screen`, async ({ page }) => {
      await page.goto(path);

      for (const text of texts) await expect(page.locator('#root')).toContainText(text);
    });
  }
});

test.describe('without JavaScript, from a page that is not there', () => {
  test.use({ javaScriptEnabled: false });

  test('ordinary links lead on to every page', async ({ page }) => {
    await page.goto('/no-such-page');

    await page
      .getByRole('navigation', { name: 'All pages' })
      .getByRole('link', { name: 'about' })
      .click();

    await expect(page).toHaveURL(/\/about$/);
    await expect(page.locator('#root')).toContainText(firstWords(content.about?.html ?? ''));
  });
});

test('the build writes a page per route with its canonical title, and 404.html', () => {
  // The files on disk are the local build's, not a deployed site's.
  test.skip(!!process.env.E2E_BASE_URL, 'Checks the local build in dist/');
  for (const { route, path } of routes) {
    const file = dist(outputFile(path));
    expect(existsSync(file), path).toBe(true);
    expect(readFileSync(file, 'utf8'), path).toContain(`<title>${titleFor(route)}</title>`);
  }
  // The 404 page shows the home screen, so a visitor without JavaScript can go on.
  const missing = readFileSync(dist('404.html'), 'utf8');
  expect(missing).toContain(content.home?.tagline ?? 'no home tagline');
  expect(missing).not.toMatch(/Unknown command: 404/);
});

test('prerendered pages hydrate without errors and still work', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));

  for (const { path } of oneOfEachKind) {
    await open(page, path);
    expect(errors, path).toEqual([]);
  }
  // A command that leads elsewhere, so the URL changing proves it ran.
  const next = new URL(page.url()).pathname === '/about' ? 'contact' : 'about';
  await page.getByRole('textbox', { name: 'Command' }).fill(next);
  await page.getByRole('textbox', { name: 'Command' }).press('Enter');
  await expect(page).toHaveURL(`/${next}`);

  expect(errors).toEqual([]);
});

test('a path that was not prerendered renders fresh for that path', async ({ page }) => {
  await open(page, '/nope');

  await expect(page.locator('.message').last()).toContainText('Unknown command: nope.');
  // The markup served for the path was replaced, not added to.
  await expect(page.locator('.echo')).toHaveText(['> nope']);
});
