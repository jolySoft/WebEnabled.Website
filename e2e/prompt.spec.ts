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

  // A transparent outline: invisible, but forced-colors modes still paint it.
  await expect(prompt).toHaveCSS('outline-color', 'rgba(0, 0, 0, 0)');
  await expect(page.locator('.prompt .caret')).toBeVisible();
  // Focused from the keyboard too: Shift+Tab to a real control, which keeps the ring, and back.
  await page.keyboard.press('Shift+Tab');
  await expect(prompt).not.toBeFocused();
  await expect(page.locator(':focus')).toHaveCSS('outline-style', 'solid');
  await page.keyboard.press('Tab');
  await expect(prompt).toBeFocused();
  await expect(prompt).toHaveCSS('outline-color', 'rgba(0, 0, 0, 0)');
});

test('the inverse-video selection is painted only while the prompt has focus', async ({ page }) => {
  await open(page);
  const prompt = page.getByRole('textbox', { name: 'Command' });
  await prompt.fill('about');
  await prompt.selectText();
  // Accent pixels in a screenshot of the input: the selection's background.
  const accentPixels = async () => {
    const png = (await prompt.screenshot()).toString('base64');
    return page.evaluate(async (data) => {
      const image = new Image();
      image.src = `data:image/png;base64,${data}`;
      await image.decode();
      const canvas = Object.assign(document.createElement('canvas'), {
        width: image.width,
        height: image.height,
      });
      const context = canvas.getContext('2d');
      context?.drawImage(image, 0, 0);
      const pixels = context?.getImageData(0, 0, image.width, image.height).data ?? [];
      let count = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        const [r, g, b] = [pixels[i] ?? 0, pixels[i + 1] ?? 0, pixels[i + 2] ?? 0];
        if (Math.abs(r - 240) < 12 && Math.abs(g - 90) < 12 && Math.abs(b - 48) < 12) count++;
      }
      return count;
    }, png);
  };

  expect(await accentPixels()).toBeGreaterThan(100);
  await prompt.blur();
  expect(await accentPixels()).toBe(0);
});

test('in forced-colors mode the focused prompt keeps a painted 2 px ring', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await open(page);
  const prompt = page.getByRole('textbox', { name: 'Command' });
  await expect(prompt).toBeFocused();

  await expect(prompt).toHaveCSS('outline-style', 'solid');
  await expect(prompt).toHaveCSS('outline-width', '2px');
  await expect(prompt).not.toHaveCSS('outline-color', 'rgba(0, 0, 0, 0)');
});

test('selected text in the focused prompt is in inverse video, so focus stays visible', async ({
  page,
}) => {
  await open(page);
  const prompt = page.getByRole('textbox', { name: 'Command' });
  await prompt.fill('about');
  await prompt.selectText();

  const selection = await prompt.evaluate((input) => {
    const style = getComputedStyle(input, '::selection');
    return { background: style.backgroundColor, color: style.color };
  });
  expect(selection).toEqual({ background: accent, color: 'rgb(22, 24, 27)' });
});

test('the underscore shows only while the prompt has focus', async ({ page }) => {
  await open(page);
  const caret = page.locator('.prompt .caret');
  await expect(caret).toBeVisible();

  await page.getByRole('textbox', { name: 'Command' }).blur();

  await expect(caret).toBeHidden();
});
