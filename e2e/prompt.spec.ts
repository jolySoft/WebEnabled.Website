import { expect, test } from '@playwright/test';
import { open } from './helpers.ts';

const accent = 'rgb(240, 90, 48)';

test('history and completion work from the keyboard', async ({ page }) => {
  await open(page);
  const prompt = page.getByRole('textbox', { name: 'Command' });
  await expect(prompt).toBeFocused();

  await prompt.pressSequentially('ab');
  await prompt.press('Tab');
  await expect(prompt).toHaveValue('about');
  await prompt.press('Enter');
  await expect(page).toHaveURL(/\/about$/);

  await prompt.press('ArrowUp');
  await expect(prompt).toHaveValue('about');
});

test('an empty prompt shows a blinking accent underscore; typing shows the accent caret', async ({
  page,
}) => {
  await open(page);
  const caret = page.locator('.prompt .caret');
  const prompt = page.getByRole('textbox', { name: 'Command' });

  await expect(caret).toBeVisible();
  await expect(caret).toHaveText('_');
  await expect(caret).toHaveCSS('color', accent);
  await expect(caret).not.toHaveCSS('animation-name', 'none');

  await prompt.pressSequentially('cv');
  await expect(caret).toBeHidden();
  await expect(prompt).toHaveCSS('caret-color', accent);
});

test('the underscore stops blinking under reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);

  await expect(page.locator('.prompt .caret')).toHaveCSS('animation-name', 'none');
});

test('the focused prompt has no focus box: its caret shows focus instead', async ({ page }) => {
  await open(page);
  const prompt = page.getByRole('textbox', { name: 'Command' });
  await expect(prompt).toBeFocused();

  await expect(prompt).toHaveCSS('outline-style', 'none');
  await expect(page.locator('.prompt .caret')).toBeVisible();
  // Focused from the keyboard too: Shift+Tab away and Tab back.
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(prompt).toBeFocused();
  await expect(prompt).toHaveCSS('outline-style', 'none');
});

test('the underscore shows only while the prompt has focus', async ({ page }) => {
  await open(page);
  const caret = page.locator('.prompt .caret');
  await expect(caret).toBeVisible();

  await page.getByRole('textbox', { name: 'Command' }).blur();

  await expect(caret).toBeHidden();
});
