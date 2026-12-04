import { expect, test } from '@playwright/test';
import { open } from './helpers.ts';

const accent = 'rgb(240, 90, 48)';
const ground = 'rgb(22, 24, 27)';
const height = async (locator: import('@playwright/test').Locator) =>
  (await locator.boundingBox())?.height ?? 0;

test('the phone shows the top bar, not the tab bar or the banner', async ({ page }) => {
  await open(page);

  await expect(page.locator('nav.topbar')).toBeVisible();
  expect(await height(page.locator('nav.topbar'))).toBeGreaterThanOrEqual(48);
  await expect(page.locator('nav.topbar .wordmark')).toHaveText(/Web3nabled\s*>_/);
  await expect(page.locator('nav.tabbar')).toBeHidden();
  await expect(page.getByRole('img', { name: 'Web3nabled' })).toBeHidden();
  await expect(page.getByRole('textbox', { name: 'Command' })).not.toBeFocused();
});

test('the counter is muted, and the command column narrower, as in the reference', async ({
  page,
}) => {
  await open(page);

  const counter = page.locator('nav.topbar').getByRole('button', { name: 'Tabs, 1 open' });
  await expect(counter).toHaveCSS('color', 'rgb(154, 161, 168)');
  await expect(counter).toHaveCSS('font-weight', '400');
  const command = page.locator('.command-list .command').first();
  expect(Math.round((await command.boundingBox())?.width ?? 0)).toBe(90);
});

test('16 px padding, 44 px tap targets and 20 px titles', async ({ page }) => {
  await open(page);
  await expect(page.locator('.screen')).toHaveCSS('padding-left', '16px');
  for (const button of await page.locator('.command-list .command').all()) {
    expect(await height(button)).toBeGreaterThanOrEqual(44);
  }

  await open(page, '/about');
  const title = page.getByRole('heading', { level: 2, name: 'about' });
  await expect(title).toHaveCSS('font-size', '20px');
  await expect(title).toHaveCSS('line-height', '28px');
});

test('project rows sit on two lines, details under the title', async ({ page }) => {
  await open(page, '/services/agile');
  const row = page.locator('.rows .row').first();

  expect(await height(row)).toBeGreaterThanOrEqual(56);
  const title = await row.locator('.row-title').boundingBox();
  const detail = await row.locator('.row-detail').boundingBox();
  expect(detail?.y ?? 0).toBeGreaterThan(title?.y ?? 0);
});

test('the counter opens the tab list, with the current tab in inverse video', async ({ page }) => {
  await open(page, '/services/agile');

  await page
    .locator('nav.topbar')
    .getByRole('button', { name: /^Tabs, 2 open/ })
    .tap();
  const list = page.getByRole('dialog', { name: 'Tab list' });
  await expect(list).toBeVisible();
  const current = list.locator('li.current');
  await expect(current).toHaveCSS('background-color', accent);
  await expect(current.getByRole('button', { name: /^2 / })).toHaveCSS('color', ground);

  await list.getByRole('button', { name: '1 home' }).tap();
  await expect(list).toBeHidden();
  await expect(page).toHaveURL(/\/$/);
});

test('keyboard focus stays inside the open tab list', async ({ page }) => {
  await open(page, '/services/agile');
  await page
    .locator('nav.topbar')
    .getByRole('button', { name: /^Tabs, / })
    .click();
  const list = page.getByRole('dialog', { name: 'Tab list' });

  // Past the last control, focus leaves the page for the browser (the body here)
  // and comes back into the list: it never reaches anything behind it.
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press('Tab');
    const where = await list.evaluate((dialog) =>
      dialog.contains(document.activeElement) ? 'list' : document.activeElement?.tagName,
    );
    expect(['list', 'BODY']).toContain(where);
  }
});

test('a client has no logo slot on the phone', async ({ page }) => {
  await open(page, '/clients/euromoney');
  // Real clients have no logo yet, so add one as the screen would render it.
  const display = await page.locator('.client-head').evaluate((head) => {
    const logo = document.createElement('pre');
    logo.className = 'logo';
    logo.textContent = 'LOGO';
    head.append(logo);
    return getComputedStyle(logo).display;
  });

  expect(display).toBe('none');
});

test('close controls and contact links are 44 px tap targets', async ({ page }) => {
  await open(page, '/services/agile');
  expect(
    await height(page.locator('nav.topbar').getByRole('button', { name: 'Close tab' })),
  ).toBeGreaterThanOrEqual(44);
  await page
    .locator('nav.topbar')
    .getByRole('button', { name: /^Tabs, / })
    .tap();
  const list = page.getByRole('dialog', { name: 'Tab list' });
  expect(
    await height(list.getByRole('button', { name: 'Close the tab list' })),
  ).toBeGreaterThanOrEqual(44);

  await open(page, '/contact');
  for (const link of await page.locator('.links a').all()) {
    expect(await height(link)).toBeGreaterThanOrEqual(44);
  }
});

test('widening past the breakpoint closes the tab list and frees the page', async ({ page }) => {
  await open(page, '/services/agile');
  await page
    .locator('nav.topbar')
    .getByRole('button', { name: /^Tabs, / })
    .tap();
  await expect(page.getByRole('dialog', { name: 'Tab list' })).toBeVisible();

  await page.setViewportSize({ width: 1280, height: 800 });

  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('main')).not.toHaveAttribute('inert');
  await expect(page.locator('nav.tabbar')).not.toHaveAttribute('inert');
});

test('help drops the url and where columns on the phone', async ({ page }) => {
  await open(page);
  await page.getByRole('textbox', { name: 'Command' }).fill('help');
  await page.getByRole('textbox', { name: 'Command' }).press('Enter');

  const table = page.getByRole('table').first();
  await expect(table.getByRole('columnheader', { name: 'shows' })).toBeVisible();
  await expect(table.getByRole('columnheader', { name: 'url' })).toBeHidden();
  for (const button of await page.locator('.help-table .command').all()) {
    expect(await height(button)).toBeGreaterThanOrEqual(44);
  }
});

test('list rows are 44 px tap targets, and clients drop the project count', async ({ page }) => {
  for (const path of ['/services', '/clients']) {
    await open(page, path);
    for (const row of await page.locator('.rows .row').all()) {
      expect(await height(row)).toBeGreaterThanOrEqual(44);
    }
  }
  await expect(page.locator('.row-count').first()).toBeHidden();
});

test('the tapped prompt has no focus box', async ({ page }) => {
  await open(page);
  const prompt = page.getByRole('textbox', { name: 'Command' });

  await prompt.tap();

  await expect(prompt).toBeFocused();
  await expect(prompt).toHaveCSS('outline-color', 'rgba(0, 0, 0, 0)');
  await expect(page.locator('.prompt .caret')).toBeVisible();
});
