import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { loadContent } from '../src/content/loadContent.ts';
import { readContentFiles } from '../vite-plugins/content.ts';
import { open } from './helpers.ts';

// The real content, so these tests follow renames in design_assets/content/.
const content = loadContent(
  await readContentFiles(new URL('../design_assets/content', import.meta.url).pathname),
);
const client = content.clients.find((c) => c.projects.length > 0);
const project = client?.projects[0];
if (!client || !project) throw new Error('The content needs a client with a project');

const screens = [
  '/services/agile',
  `/clients/${client.slug}`,
  `/clients/${client.slug}/${project.slug}`,
];

test('project rows follow the reference grid', async ({ page }) => {
  await open(page, '/services/agile');

  const row = page.locator('.rows .row').first();
  await expect(row).toBeVisible();
  const columns = await row.evaluate((button) => getComputedStyle(button).gridTemplateColumns);
  // 2ch, the title, up to 28ch and up to 8ch, at 9 px a character.
  expect(columns.split(' ')).toHaveLength(4);
  expect(columns.split(' ')[0]).toBe('18px');
  await expect(row).toHaveCSS('column-gap', '18px');
  expect((await row.boundingBox())?.height).toBeGreaterThanOrEqual(36);
});

test('a client shows its details and projects', async ({ page }) => {
  await open(page, `/clients/${client.slug}`);

  await expect(page.getByRole('heading', { level: 2, name: client.name })).toBeVisible();
  await expect(page.getByRole('list', { name: 'projects' }).getByRole('listitem')).toHaveCount(
    client.projects.length,
  );
});

test('a project shows its case study', async ({ page }) => {
  await open(page, `/clients/${client.slug}/${project.slug}`);

  await expect(page.getByRole('heading', { level: 2, name: project.title })).toBeVisible();
});

for (const path of screens) {
  test(`${path} has no serious or critical accessibility violations`, async ({ page }) => {
    await open(page, path);
    await expect(page.locator('.case')).toBeVisible();

    const { violations } = await new AxeBuilder({ page }).analyze();
    const blocking = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(blocking.map((v) => `${v.id} (${v.impact})`)).toEqual([]);
  });
}

test('blocks of a body inside a tab screen keep the prose spacing', async ({ page }) => {
  await open(page, '/services/agile');
  // Real bodies are one paragraph today, so add a second, as Markdown would.
  const second = await page
    .locator('.case .prose')
    .first()
    .evaluate((prose) => {
      const p = document.createElement('p');
      p.textContent = 'Second paragraph.';
      prose.append(p);
      return getComputedStyle(p).marginTop;
    });

  expect(second).toBe('8px');
});
