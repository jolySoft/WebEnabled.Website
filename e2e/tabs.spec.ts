import { expect, test } from '@playwright/test';
import { open, type } from './helpers.ts';

test('tabs open, switch and close, with the URL following', async ({ page }) => {
  await open(page);
  const nav = page.getByRole('navigation', { name: 'Open tabs' });

  await type(page, 'services agile');
  await expect(nav.getByRole('button', { name: '2 services/agile' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(page).toHaveURL(/\/services\/agile$/);
  await expect(page).toHaveTitle('agile · services · Web3nabled');
  // Only the active tab shows: the main scrollback is hidden behind it.
  await expect(page.locator('.scrollback')).toBeHidden();

  await nav.getByRole('button', { name: '1 home' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('log')).toBeVisible();

  await type(page, 'tab 2');
  await expect(page).toHaveURL(/\/services\/agile$/);

  await nav.getByRole('button', { name: 'Close tab 2' }).click();
  await expect(nav.getByRole('button')).toHaveText(['1 home']);
  await expect(page).toHaveURL(/\/$/);
});

test('the tab bar scrolls sideways when tabs overflow', async ({ page }) => {
  await open(page);

  await expect(page.getByRole('navigation', { name: 'Open tabs' })).toHaveCSS('overflow-x', 'auto');
});

test('a tab URL opens its tab over the home screen', async ({ page }) => {
  await open(page, '/services/agile');

  await expect(
    page
      .getByRole('navigation', { name: 'Open tabs' })
      .getByRole('button', { name: '2 services/agile' }),
  ).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('region', { name: 'tab 2, services/agile' })).toBeVisible();
});

test("above 860 px the phone's top bar is hidden", async ({ page }) => {
  await open(page);

  await expect(page.locator('nav.topbar')).toBeHidden();
  await expect(page.locator('nav.tabbar')).toBeVisible();
});
