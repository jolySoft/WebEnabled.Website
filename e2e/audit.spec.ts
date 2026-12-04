import { expect, test } from '@playwright/test';
import { loadContent } from '../src/content/loadContent.ts';
import {
  allRoutes,
  knownSlugs,
  placement,
  routeToCommand,
  routeToPath,
} from '../src/commands/routes.ts';
import { tabFor } from '../src/terminal/tabs.ts';
import { readContentFiles } from '../vite-plugins/content.ts';
import { echoes, expectScreen, open, type } from './helpers.ts';

// SPEC §14, walked over every route the real content generates, on desktop and phone.
const content = loadContent(
  await readContentFiles(new URL('../design_assets/content', import.meta.url).pathname),
);
const routes = allRoutes(knownSlugs(content)).map((route) => ({
  command: routeToCommand(route),
  path: routeToPath(route),
  // The tab's label, for screens that open in one (SPEC §3).
  tab: placement(route) === 'tab' ? tabFor(route, routeToCommand(route)).label : undefined,
}));

test('every route can be typed, and shows its screen at its URL', async ({ page }) => {
  test.slow();
  await open(page);
  for (const { command, path, tab } of routes) {
    await type(page, command);

    await expect(page, command).toHaveURL(path);
    await expectScreen(page, tab, command);
  }
});

test('browser back through every route keeps URL and screen in agreement, without repeats', async ({
  page,
}) => {
  test.slow();
  await open(page);
  const walked = routes.filter(({ path }) => path !== '/');
  for (const { command } of walked) await type(page, command);
  const printed = await echoes(page).count();

  for (const { command, path, tab } of walked.toReversed().slice(1)) {
    await page.goBack();

    await expect(page).toHaveURL(path);
    await expectScreen(page, tab, command);
  }
  await page.goBack();
  await expect(page).toHaveURL('/');
  await expect(echoes(page)).toHaveCount(printed);
});

test('every route loads from its URL', async ({ page }) => {
  test.slow();
  for (const { command, path, tab } of routes) {
    await open(page, path);

    await expect(page).toHaveURL(path);
    await expectScreen(page, tab, command);
  }
});

test('the natural ways to ask for a service work', async ({ page }) => {
  await open(page);
  await type(page, 'service agile');
  await expect(page).toHaveURL('/services/agile');

  await type(page, 'engineering');
  await page.getByRole('button', { name: 'services engineering' }).click();
  await expect(page).toHaveURL('/services/engineering');
});

test('the page itself never scrolls: only the terminal does, and the prompt stays at the bottom', async ({
  page,
}) => {
  await open(page);
  for (const command of ['clients', 'help', 'services', 'clients']) await type(page, command);

  const { height, inner, scrollY } = await page.evaluate(() => ({
    height: document.documentElement.scrollHeight,
    inner: window.innerHeight,
    scrollY: window.scrollY,
  }));
  expect(height).toBeLessThanOrEqual(inner);
  expect(scrollY).toBe(0);
  const prompt = await page.locator('form.prompt').boundingBox();
  expect(Math.round((prompt?.y ?? 0) + (prompt?.height ?? 0))).toBe(inner);
});

test('on the phone, the page does not scroll with the tab list open or after closing it', async ({
  page,
}, { project }) => {
  test.skip(project.name !== 'phone', 'The tab list is the phone layout');
  await open(page);
  for (const command of ['clients', 'help', 'services agile']) await type(page, command);
  const flat = async () => {
    const { height, inner, scrollY } = await page.evaluate(() => ({
      height: document.documentElement.scrollHeight,
      inner: window.innerHeight,
      scrollY: window.scrollY,
    }));
    expect(height).toBeLessThanOrEqual(inner);
    expect(scrollY).toBe(0);
  };

  await page.getByRole('button', { name: /^Tabs, / }).tap();
  await expect(page.getByRole('dialog', { name: 'Tab list' })).toBeVisible();
  await flat();
  await page.getByRole('button', { name: 'Close the tab list' }).tap();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await flat();
});
