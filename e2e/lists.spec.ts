import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { loadContent } from '../src/content/loadContent.ts';
import { readContentFiles } from '../vite-plugins/content.ts';
import { open, type } from './helpers.ts';

// The real content, so these tests follow changes in design_assets/content/.
const content = loadContent(
  await readContentFiles(new URL('../design_assets/content', import.meta.url).pathname),
);
const accent = 'rgb(240, 90, 48)';
const columns = (row: import('@playwright/test').Locator) =>
  row.evaluate((button) => getComputedStyle(button).gridTemplateColumns.split(' '));

test('services lists each service as a name and one line, as in the reference', async ({
  page,
}) => {
  await open(page, '/services');

  const rows = page.locator('.services-list .row');
  await expect(rows).toHaveCount(content.services.length);
  // 12ch for the name, at 9 px a character, then the summary.
  expect(await columns(rows.first())).toHaveLength(2);
  expect((await columns(rows.first()))[0]).toBe('108px');
  await expect(rows.first().locator('.row-title')).toHaveCSS('color', accent);
  expect((await rows.first().boundingBox())?.height).toBeGreaterThanOrEqual(36);
  await expect(page.locator('.footnote')).toHaveCSS('font-size', '13px');
});

test('clients lists numbered rows in five columns, and a row opens its client', async ({
  page,
}) => {
  await open(page, '/clients');

  const rows = page.locator('.rows.counted .row');
  await expect(rows).toHaveCount(content.clients.length);
  // 2ch, then up to 28ch, 20ch, 14ch and 12ch.
  expect(await columns(rows.first())).toHaveLength(5);
  expect((await columns(rows.first()))[0]).toBe('18px');
  await rows.first().click();

  await expect(page).toHaveURL(`/clients/${content.clients[0]?.slug}`);
});

test('writing prints its empty line while there are no articles', async ({ page }) => {
  test.skip(content.articles.length > 0, 'There are articles now');
  await open(page, '/writing');

  await expect(page.getByText(content.lists?.writing.empty ?? '')).toBeVisible();
});

test('cv --download says there is nothing yet without cv.pdf', async ({ page }) => {
  test.skip(content.cvPdf, 'There is a cv.pdf now');
  await open(page);
  await type(page, 'cv --download');

  await expect(page.getByText('cv --download: nothing here yet.')).toBeVisible();
});

for (const path of ['/services', '/clients']) {
  test(`${path} passes axe`, async ({ page }) => {
    await open(page, path);
    const { violations } = await new AxeBuilder({ page }).analyze();
    const blocking = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(blocking.map((v) => `${v.id} (${v.impact})`)).toEqual([]);
  });
}
