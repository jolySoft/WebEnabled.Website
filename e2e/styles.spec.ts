import { expect, test } from '@playwright/test';

// SPEC §9 and §12, values from design_assets/tokens/tokens.css.
const ground = 'rgb(22, 24, 27)'; // --color-ground #16181b
const text = 'rgb(230, 232, 234)'; // --color-text #e6e8ea
const accent = 'rgb(240, 90, 48)'; // --color-accent #f05a30

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#root')).not.toBeEmpty();
});

test('the design tokens are defined on the root element', async ({ page }) => {
  const token = await page.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue('--color-accent').trim(),
  );

  expect(token).toBe('#f05a30');
});

test('the page is set in the base type on the ground colour', async ({ page }) => {
  await expect(page.locator('html')).toHaveCSS('background-color', ground);

  const body = page.locator('body');
  await expect(body).toHaveCSS('margin', '0px');
  await expect(body).toHaveCSS('color', text);
  await expect(body).toHaveCSS('font-family', /^"JetBrains Mono NL", /);
  await expect(body).toHaveCSS('font-size', '15px');
  await expect(body).toHaveCSS('line-height', '24px');
});

test('a control focused from the keyboard shows the accent focus ring', async ({ page }) => {
  // The page has no controls until the terminal arrives (slice 06), so add one.
  await page.evaluate(() => {
    const probe = document.createElement('button');
    probe.type = 'button';
    probe.textContent = 'probe';
    document.body.prepend(probe);
  });

  await page.keyboard.press('Tab');

  const probe = page.getByRole('button', { name: 'probe' });
  await expect(probe).toBeFocused();
  await expect(probe).toHaveCSS('outline-style', 'solid');
  await expect(probe).toHaveCSS('outline-width', '2px');
  await expect(probe).toHaveCSS('outline-color', accent);
  await expect(probe).toHaveCSS('outline-offset', '2px');
});
