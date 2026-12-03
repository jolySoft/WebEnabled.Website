import { expect, test } from '@playwright/test';

test('the home page shows the site heading', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveTitle('Web3nabled');
  await expect(page.getByRole('heading', { level: 1, name: 'Web3nabled' })).toBeVisible();
  await expect(page.getByText('Hello, world')).toBeVisible();
});
