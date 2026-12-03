import { expect, test } from '@playwright/test';
import { open } from './helpers.ts';

test.beforeEach(async ({ page }) => {
  await open(page);
});

test('the banner is set on whole-pixel cells: 720 × 152 px in the accent colour', async ({
  page,
}) => {
  const banner = page.getByRole('img', { name: 'Web3nabled' });

  await expect(banner).toHaveCSS('font-size', '15px');
  await expect(banner).toHaveCSS('line-height', '19px');
  await expect(banner).toHaveCSS('white-space', 'pre');
  await expect(banner).toHaveCSS('color', 'rgb(240, 90, 48)');
  // Measure in JetBrains Mono NL, not the fallback font it swaps from.
  await page.evaluate(() => document.fonts.ready);
  const box = await banner.boundingBox();
  expect(box && { width: Math.round(box.width), height: Math.round(box.height) }).toEqual({
    width: 720,
    height: 152,
  });
});

test('a typed command runs, and clear empties the scrollback', async ({ page }) => {
  const prompt = page.getByRole('textbox', { name: 'Command' });
  const log = page.getByRole('log');

  await prompt.fill('abuot');
  await prompt.press('Enter');
  await expect(log).toContainText('Unknown command: abuot. Did you mean about?');
  await expect(prompt).toHaveValue('');

  await prompt.fill('clear');
  await prompt.press('Enter');
  await expect(log).toBeEmpty();
});
