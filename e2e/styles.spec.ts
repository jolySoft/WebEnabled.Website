import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

// SPEC §9 and §12, values from design_assets/tokens/tokens.css.
const ground = 'rgb(22, 24, 27)'; // --color-ground #16181b
const text = 'rgb(230, 232, 234)'; // --color-text #e6e8ea
const accent = 'rgb(240, 90, 48)'; // --color-accent #f05a30

async function open(page: Page) {
  await page.goto('/');
  // React renders after the load event.
  await expect(page.locator('#root')).not.toBeEmpty();
}

const sha256 = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');

test.describe('base styles', () => {
  test.beforeEach(async ({ page }) => {
    await open(page);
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

  test('headings use the title and body sizes from the tokens', async ({ page }) => {
    // The page has no level-2 heading until the screens arrive (slice 09), so add one.
    await page.evaluate(() => {
      const h2 = document.createElement('h2');
      h2.textContent = 'probe';
      document.body.append(h2);
    });

    const h1 = page.getByRole('heading', { level: 1 });
    await expect(h1).toHaveCSS('font-size', '24px');
    await expect(h1).toHaveCSS('line-height', '32px');
    const h2 = page.getByRole('heading', { level: 2 });
    await expect(h2).toHaveCSS('font-size', '15px');
    await expect(h2).toHaveCSS('line-height', '24px');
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
});

test.describe('fonts', () => {
  // Every request the page makes while loading and while forcing both weights,
  // and the faces that loaded. A face that fails to load is left out rather
  // than throwing, so each test fails on its own assertion.
  async function loadFonts(page: Page) {
    const requests: { url: string; font: boolean }[] = [];
    page.on('request', (r) => requests.push({ url: r.url(), font: r.resourceType() === 'font' }));
    await open(page);
    const loaded = await page.evaluate(async () => {
      const weights = ['400', '700'];
      const faces = await Promise.all(
        weights.map((w) => document.fonts.load(`${w} 15px "JetBrains Mono NL"`).catch(() => [])),
      );
      return faces.flat().map((f) => `${f.family.replaceAll('"', '')} ${f.weight}`);
    });
    return { requests, loaded };
  }

  test('both weights of JetBrains Mono NL load from the site itself', async ({ page }) => {
    const { requests, loaded } = await loadFonts(page);

    expect(loaded.sort()).toEqual(['JetBrains Mono NL 400', 'JetBrains Mono NL 700']);
    const fonts = requests.filter((r) => r.font).map((r) => new URL(r.url).origin);
    expect(new Set(fonts)).toEqual(new Set([new URL(page.url()).origin]));
  });

  test('the served fonts are the unmodified files from design_assets', async ({ page }) => {
    // Byte-identical files keep the block elements (U+2580 to U+259F) the banner needs.
    const { requests } = await loadFonts(page);
    const served = await Promise.all(
      requests
        .filter((r) => r.font)
        .map(async (r) => sha256(await (await page.request.get(r.url)).body())),
    );
    const originals = await Promise.all(
      ['Regular', 'Bold'].map(async (w) =>
        sha256(
          await readFile(
            new URL(`../design_assets/fonts/JetBrainsMonoNL-${w}.woff2`, import.meta.url),
          ),
        ),
      ),
    );

    expect(served.sort()).toEqual(originals.sort());
  });

  test('the page makes no requests to other origins', async ({ page }) => {
    const { requests } = await loadFonts(page);
    const origin = new URL(page.url()).origin;

    expect(requests.map((r) => r.url).filter((url) => new URL(url).origin !== origin)).toEqual([]);
  });
});
