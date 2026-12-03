import { expect, test, type Locator } from '@playwright/test';
import { open } from './helpers.ts';

const accent = 'rgb(240, 90, 48)';
const before = (locator: Locator) =>
  locator.evaluate((element) => {
    const style = getComputedStyle(element, '::before');
    return { content: style.content, color: style.color };
  });

test('about: an accent # title, ## headings and a next row', async ({ page }) => {
  await open(page, '/about');

  const title = page.getByRole('heading', { level: 1, name: 'about' });
  await expect(title).toBeVisible();
  expect(await before(title)).toEqual({ content: '"# "', color: accent });
  const heading = page.getByRole('heading', { level: 2, name: 'how I work' });
  expect(await before(heading)).toEqual({ content: '"## "', color: accent });
  await expect(page.locator('.next')).toHaveText('next services clients contact cv');
});

test('an echo sits 8 px above its output', async ({ page }) => {
  await open(page, '/about');

  await expect(page.locator('.entry').first()).toHaveCSS('row-gap', '8px');
});

test('contact: labelled links', async ({ page }) => {
  await open(page, '/contact');

  await expect(page.getByRole('link', { name: /linkedin\.com/ })).toHaveAttribute(
    'href',
    /^https:\/\/www\.linkedin\.com\//,
  );
});

test('cv: the summary', async ({ page }) => {
  await open(page, '/cv');

  await expect(page.locator('.prose')).toContainText('twenty years');
});
