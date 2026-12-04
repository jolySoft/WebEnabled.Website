import { expect, type Locator, type Page } from '@playwright/test';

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

/** The echoed commands in the main terminal's scrollback. */
export const echoes = (page: Page): Locator => page.locator('[role=log] .echo');

/**
 * Asserts what the terminal shows: the tab labelled `tab` with its screen, or
 * the main terminal with the entry for `command` in view and no tab over it.
 */
export async function expectScreen(page: Page, tab: string | undefined, command: string) {
  const tabScreen = page.locator('.tab-view > section');
  if (tab !== undefined) {
    await expect(tabScreen, command).toBeVisible();
    await expect(tabScreen, command).toHaveAttribute(
      'aria-label',
      new RegExp(`^tab \\d+, ${tab}$`),
    );
    return;
  }
  await expect(tabScreen, command).toHaveCount(0);
  const entry = page.locator('[role=log] > .entry', {
    has: page.locator('.echo', { hasText: new RegExp(`^> ${command}$`) }),
  });
  await expect(entry.last(), command).toBeInViewport();
}
