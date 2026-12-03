import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// §12: no serious or critical violations. Later slices add their routes here.
const routes = ['/'];

for (const route of routes) {
  test(`${route} has no serious or critical accessibility violations`, async ({ page }) => {
    await page.goto(route);
    // React renders after the load event; scan the app, not the empty #root.
    await expect(page.locator('#root')).not.toBeEmpty();

    const { violations } = await new AxeBuilder({ page }).analyze();
    const blocking = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');

    expect(
      blocking.map((v) => `${v.id} (${v.impact}): ${v.help} [${v.nodes.length} nodes]`),
    ).toEqual([]);
  });
}
