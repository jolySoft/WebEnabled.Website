import { expect, type Page } from '@playwright/test';

/**
 * Loads a route and waits until the app is live. Pages are prerendered, so
 * content is there at once; the terminal marks itself ready once hydrated.
 */
export async function open(page: Page, route = '/') {
  await page.goto(route);
  await expect(page.locator('.terminal[data-ready]')).toBeAttached();
}

/** Types a command at the prompt and runs it. */
export async function type(page: Page, command: string) {
  const prompt = page.getByRole('textbox', { name: 'Command' });
  await prompt.fill(command);
  await prompt.press('Enter');
}
