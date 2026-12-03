import { expect, test } from '@playwright/test';

test('the home page shows the terminal', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveTitle('Web3nabled');
  await expect(page.getByRole('img', { name: 'Web3nabled' })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Command' })).toBeVisible();
});
