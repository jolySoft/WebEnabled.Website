import { expect, test } from '@playwright/test';
import { open, type } from './helpers.ts';

test.beforeEach(async ({ page }) => {
  await open(page);
});

test('the banner is the reference line art: 69 × 5, bold, accent, 621 × 95 px', async ({
  page,
}) => {
  const banner = page.getByRole('img', { name: 'Web3nabled' });

  await expect(banner).toHaveCSS('font-weight', '700');
  await expect(banner).toHaveCSS('font-size', '15px');
  await expect(banner).toHaveCSS('line-height', '19px');
  await expect(banner).toHaveCSS('white-space', 'pre');
  await expect(banner).toHaveCSS('color', 'rgb(240, 90, 48)');
  // Measure in JetBrains Mono NL, not the fallback font it swaps from.
  await page.evaluate(() => document.fonts.ready);
  const box = await banner.boundingBox();
  expect(box && { width: Math.round(box.width), height: Math.round(box.height) }).toEqual({
    width: 621,
    height: 95,
  });
});

test('a typed command runs, and clear empties the scrollback', async ({ page }) => {
  const prompt = page.getByRole('textbox', { name: 'Command' });
  const log = page.getByRole('log');

  await type(page, 'abuot');
  await expect(log).toContainText('Unknown command: abuot. Did you mean about?');
  await expect(prompt).toHaveValue('');

  await type(page, 'clear');
  await expect(log).toBeEmpty();
});
