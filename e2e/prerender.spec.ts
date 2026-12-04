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

/** The first words of some rendered Markdown, as a visitor reads them. */
function firstWords(html: string, count = 5): string {
  const text = html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
  return text.split(/\s+/).filter(Boolean).slice(0, count).join(' ');
}

/** What each route's screen must show, taken from the content it renders. */
function shows(route: Route): string {
  switch (route.screen) {
    case 'home':
      return content.home?.tagline ?? '';
    case 'about':
      return firstWords(content.about?.html ?? '');
    case 'cv':
      return firstWords(content.cv?.html ?? '');
    case 'contact':
      return content.contact?.links[0]?.text ?? '';
    case 'services':
      return content.services[0]?.summary ?? '';
    case 'clients':
      return content.clients[0]?.name ?? '';
    case 'writing':
      return content.articles[0]?.title ?? content.lists?.writing.empty ?? '';
    case 'service': {
      const service = content.services.find((s) => s.slug === route.name);
      return service?.html ? firstWords(service.html) : (service?.name ?? '');
    }
    case 'client':
      return content.clients.find((c) => c.slug === route.client)?.name ?? '';
    case 'project':
      return (
        content.clients
          .find((c) => c.slug === route.client)
          ?.projects.find((p) => p.slug === route.project)?.title ?? ''
      );
    case 'article':
      return content.articles.find((a) => a.slug === route.slug)?.title ?? '';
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
  expect(routes.filter((r) => r.shows === '').map((r) => r.path)).toEqual([]);
});

test.describe('with JavaScript disabled', () => {
  test.use({ javaScriptEnabled: false });

  test('every route shows its screen', async ({ page }) => {
    for (const { path, shows: text } of routes) {
      await page.goto(path);

      await expect(page.locator('#root'), path).toContainText(text);
    }
  });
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
    await expect(page.locator('#root')).toContainText(/how I work/);
  });
});

test('the build writes a page per route with its canonical title, and 404.html', () => {
  for (const { route, path } of routes) {
    const file = dist(outputFile(path));
    expect(existsSync(file), path).toBe(true);
    expect(readFileSync(file, 'utf8'), path).toContain(`<title>${titleFor(route)}</title>`);
  }
  // The 404 page shows the home screen, so a visitor without JavaScript can go on.
  const missing = readFileSync(dist('404.html'), 'utf8');
  expect(missing).toMatch(/Independent software engineer/);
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
  await page.getByRole('textbox', { name: 'Command' }).fill('cv');
  await page.getByRole('textbox', { name: 'Command' }).press('Enter');
  await expect(page).toHaveURL(/\/cv$/);

  expect(errors).toEqual([]);
});

test('a path that was not prerendered renders fresh for that path', async ({ page }) => {
  await open(page, '/nope');

  await expect(page.locator('.message').last()).toContainText('Unknown command: nope.');
  // The markup served for the path was replaced, not added to.
  await expect(page.locator('.echo')).toHaveText(['> nope']);
});
