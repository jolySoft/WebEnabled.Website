import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { open } from './helpers.ts';

// §12: no serious or critical violations. Later slices add their routes here.
const routes = ['/', '/about', '/contact', '/cv', '/nope', '/services/agile'];

for (const route of routes) {
  test(`${route} has no serious or critical accessibility violations`, async ({ page }) => {
    // Scan the rendered app, not the empty #root.
    await open(page, route);

    const { violations } = await new AxeBuilder({ page }).analyze();
    const blocking = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');

    expect(
      blocking.map((v) => `${v.id} (${v.impact}): ${v.help} [${v.nodes.length} nodes]`),
    ).toEqual([]);
  });
}

test('a short window, where the screen scrolls, has no serious or critical violations', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 400 });
  await open(page);

  const { violations } = await new AxeBuilder({ page }).analyze();
  const blocking = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');

  expect(blocking.map((v) => `${v.id} (${v.impact})`)).toEqual([]);
});
