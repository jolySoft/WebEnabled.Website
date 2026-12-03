import { expect, test } from '@playwright/test';
import { open } from './helpers.ts';

test('tapping about on the home screen types it and runs it', async ({ page }) => {
  await open(page);

  await page.getByRole('log').getByRole('button', { name: 'about' }).click();

  await expect(page.locator('.echo').last()).toHaveText('> about');
  await expect(page).toHaveURL(/\/about$/);
  await expect(page.getByRole('textbox', { name: 'Command' })).toHaveValue('');
});

test('command buttons look like the reference: text, accent and bold', async ({ page }) => {
  await open(page);
  const about = page.getByRole('log').getByRole('button', { name: 'about' });

  await expect(about).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(about).toHaveCSS('border-top-style', 'none');
  await expect(about).toHaveCSS('font-family', /^"JetBrains Mono NL"/);
  await expect(about).toHaveCSS('color', 'rgb(240, 90, 48)');
  await expect(about).toHaveCSS('font-weight', '700');
  expect((await about.boundingBox())?.height).toBeGreaterThanOrEqual(32);
});

test('tapping a project row on a service tab opens the project', async ({ page }) => {
  await open(page, '/services/agile');
  const row = page.locator('.rows .row').first();
  expect((await row.boundingBox())?.height).toBeGreaterThanOrEqual(36);

  await row.click();

  await expect(page).toHaveURL(/\/clients\/[a-z0-9-]+\/[a-z0-9-]+$/);
  await expect(page.getByRole('region', { name: /^tab 3/ })).toBeVisible();
});
