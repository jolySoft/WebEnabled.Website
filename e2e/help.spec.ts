import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { open, type } from './helpers.ts';

test('help prints every command with its URL, and passes axe', async ({ page }) => {
  await open(page);
  await type(page, 'help');

  const table = page.getByRole('table').first();
  await expect(table.getByRole('row', { name: /services <name>/ })).toContainText(
    '/services/:name',
  );
  await expect(table.getByRole('columnheader', { name: 'url' })).toBeVisible();
  await expect(page.getByText('built-ins, available on every screen')).toBeVisible();

  // As in the reference: file and the footnote are muted.
  await expect(table.getByRole('cell', { name: 'file', exact: true })).toHaveCSS(
    'color',
    'rgb(154, 161, 168)',
  );
  await expect(page.locator('.help .prose')).toHaveCSS('color', 'rgb(154, 161, 168)');

  const { violations } = await new AxeBuilder({ page }).analyze();
  const blocking = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(blocking.map((v) => `${v.id} (${v.impact})`)).toEqual([]);
});
