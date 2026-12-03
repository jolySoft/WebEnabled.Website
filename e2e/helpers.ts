import { expect, type Page } from '@playwright/test';

/** Loads a route and waits for React, which renders after the load event. */
export async function open(page: Page, route = '/') {
  await page.goto(route);
  await expect(page.locator('#root')).not.toBeEmpty();
}
