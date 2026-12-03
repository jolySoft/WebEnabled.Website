import { expect, test, type Locator } from '@playwright/test';
import { open } from './helpers.ts';

const accent = 'rgb(240, 90, 48)';
const before = (locator: Locator) =>
  locator.evaluate((element) => {
    const style = getComputedStyle(element, '::before');
    return { content: style.content, color: style.color };
  });

test('about: an accent # title, ## section headings and a next row', async ({ page }) => {
  await open(page, '/about');

  const title = page.getByRole('heading', { level: 2, name: 'about' });
  await expect(title).toBeVisible();
  expect(await before(title)).toEqual({ content: '"# "', color: accent });
  const heading = page.getByRole('heading', { level: 3, name: 'how I work' });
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

/** The vertical gap between the bottom of `above` and the top of `below`, in px. */
async function gap(above: Locator, below: Locator) {
  const a = await above.boundingBox();
  const b = await below.boundingBox();
  return Math.round((b?.y ?? 0) - ((a?.y ?? 0) + (a?.height ?? 0)));
}

test('spacing follows the references: 24 px after home and about echoes, 8 px elsewhere', async ({
  page,
}) => {
  await open(page, '/about');
  const echo = page.locator('.echo').first();
  const title = page.getByRole('heading', { level: 2, name: 'about' });
  expect(await gap(echo, title)).toBe(24);
  expect(await gap(title, page.locator('.prose p').first())).toBe(8);
  await expect(page.locator('.next')).toHaveCSS('align-items', 'center');
  await expect(page.locator('.next')).toHaveCSS('column-gap', '18px');

  await open(page, '/');
  expect(
    await gap(page.locator('.echo').first(), page.getByRole('img', { name: 'Web3nabled' })),
  ).toBe(24);

  await open(page, '/contact');
  expect(await gap(page.locator('.echo').first(), page.locator('.links'))).toBe(8);
});
