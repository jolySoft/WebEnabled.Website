import { expect, type Page } from '@playwright/test';

/** Loads a route and waits for React, which renders after the load event. */
export async function open(page: Page, route = '/') {
  await page.goto(route);
  await expect(page.locator('#root')).not.toBeEmpty();
}

/** Types a command at the prompt and runs it. */
export async function type(page: Page, command: string) {
  const prompt = page.getByRole('textbox', { name: 'Command' });
  await prompt.fill(command);
  await prompt.press('Enter');
}
