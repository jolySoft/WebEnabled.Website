import { expect, test, type Page } from '@playwright/test';
import { open, type } from './helpers.ts';

const echoes = (page: Page) => page.locator('.echo');

test('a deep link loads its command directly, with its title', async ({ page }) => {
  await open(page, '/about');

  await expect(echoes(page)).toHaveText(['> about']);
  await expect(page).toHaveTitle('about · Web3nabled');
});

test("browser back and forward follow the commands' URLs", async ({ page }) => {
  await open(page);
  await type(page, 'about');
  await expect(page).toHaveURL(/\/about$/);
  await expect(page).toHaveTitle('about · Web3nabled');

  // Going back and forward brings the earlier screens into view, without printing them again.
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await expect(page).toHaveTitle('Web3nabled');
  await expect(page.locator('.banner')).toBeInViewport();
  await expect(echoes(page)).toHaveText(['> home', '> about']);

  await page.goForward();
  await expect(page).toHaveURL(/\/about$/);
  await expect(echoes(page)).toHaveText(['> home', '> about']);
});

test('the back command goes back, and stays on the site on the first page', async ({ page }) => {
  await open(page);
  await type(page, 'back');
  await expect(page.getByText('back: nothing to go back to.')).toBeVisible();
  await expect(page).toHaveURL(/\/$/);

  await type(page, 'about');
  await type(page, 'back');
  await expect(page).toHaveURL(/\/$/);
  // Exactly the browser's back: not echoed, and home is not printed again.
  await expect(echoes(page)).toHaveText(['> home', '> back', '> about']);
});
