import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import { loadContent } from '../src/content/loadContent.ts';
import { readContentFiles } from '../vite-plugins/content.ts';
import { open } from './helpers.ts';

const content = loadContent(
  await readContentFiles(fileURLToPath(new URL('../design_assets/content', import.meta.url))),
);
const client = content.clients.find((c) => c.projects.length > 0);
const project = client?.projects[0];
if (!client || !project) throw new Error('The content needs a client with a project');
const dist = (file: string) => new URL(`../dist/${file}`, import.meta.url);

// What each page must show with no JavaScript at all.
const pages: [string, RegExp][] = [
  ['/', /Independent software engineer/],
  ['/about', /how I work/],
  ['/contact', /linkedin/],
  ['/cv', /twenty years/],
  ['/services/agile', /projects tagged agile/],
  [`/clients/${client.slug}`, new RegExp(client.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))],
  [`/clients/${client.slug}/${project.slug}`, /the problem|what I did|the outcome/],
];

test.describe('with JavaScript disabled', () => {
  test.use({ javaScriptEnabled: false });

  for (const [path, shows] of pages) {
    test(`${path} shows its content`, async ({ page }) => {
      await page.goto(path);

      await expect(page.locator('#root')).toContainText(shows);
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
    await expect(page.locator('#root')).toContainText(/how I work/);
  });
});

test('the build writes a page per route, and 404.html', () => {
  expect(readFileSync(dist('about.html'), 'utf8')).toContain('<title>about · Web3nabled</title>');
  expect(existsSync(dist(`clients/${client.slug}/${project.slug}.html`))).toBe(true);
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

  for (const [path] of pages) {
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
