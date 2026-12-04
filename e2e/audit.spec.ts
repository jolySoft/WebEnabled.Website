import { expect, test, type Page } from '@playwright/test';
import { loadContent } from '../src/content/loadContent.ts';
import {
  allRoutes,
  knownSlugs,
  placement,
  routeToCommand,
  routeToPath,
} from '../src/commands/routes.ts';
import { readContentFiles } from '../vite-plugins/content.ts';
import { open, type } from './helpers.ts';

// SPEC §14, walked over every route the real content generates, on desktop and phone.
const content = loadContent(
  await readContentFiles(new URL('../design_assets/content', import.meta.url).pathname),
);
const routes = allRoutes(knownSlugs(content)).map((route) => ({
  command: routeToCommand(route),
  path: routeToPath(route),
  tab: placement(route) === 'tab',
}));

/** What the terminal shows: the active tab's screen, or the main terminal. */
const tabScreen = (page: Page) => page.locator('.tab-view > section');
const echoes = (page: Page) => page.locator('[role=log] .echo');

test('every route can be typed, and shows its screen at its URL', async ({ page }) => {
  test.slow();
  await open(page);
  for (const { command, path, tab } of routes) {
    await type(page, command);

    await expect(page, command).toHaveURL(path);
    if (tab) await expect(tabScreen(page), command).toBeVisible();
    else await expect(echoes(page).last(), command).toHaveText(`> ${command}`);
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

  for (const { path, tab } of walked.toReversed().slice(1)) {
    await page.goBack();

    await expect(page).toHaveURL(path);
    if (tab) await expect(tabScreen(page), path).toBeVisible();
    else await expect(tabScreen(page), path).toHaveCount(0);
  }
  await page.goBack();
  await expect(page).toHaveURL('/');
  await expect(echoes(page)).toHaveCount(printed);
});

test('every route loads from its URL', async ({ page }) => {
  test.slow();
  for (const { path, tab } of routes) {
    await open(page, path);

    await expect(page).toHaveURL(path);
    if (tab) await expect(tabScreen(page), path).toBeVisible();
    else await expect(tabScreen(page), path).toHaveCount(0);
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
