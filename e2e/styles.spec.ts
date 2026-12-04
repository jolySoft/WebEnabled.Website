import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { expect, test, type Response } from '@playwright/test';
import { open } from './helpers.ts';

// SPEC §9 and §12, values from design_assets/tokens/tokens.css.
const ground = 'rgb(22, 24, 27)'; // --color-ground #16181b
const text = 'rgb(230, 232, 234)'; // --color-text #e6e8ea
const accent = 'rgb(240, 90, 48)'; // --color-accent #f05a30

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

    // On desktop the prompt has focus from load, so start just before the probe.
    await page.evaluate(() => {
      const start = document.createElement('span');
      start.tabIndex = -1;
      document.body.prepend(start);
      start.focus();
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

// One page load checks all three font criteria; soft assertions report each.
test('fonts load unmodified from the site itself, and nothing else is requested', async ({
  page,
}) => {
  // Requests include attempts that never get a response (DNS or TLS failures);
  // responses carry the bytes for the hash check.
  const requested: string[] = [];
  const responses: Response[] = [];
  page.on('request', (r) => requested.push(r.url()));
  page.on('response', (r) => responses.push(r));
  await open(page);
  // Force both weights. A face that fails to load is left out rather than
  // throwing, so the byte check below still reports what was served.
  const loaded = await page.evaluate(async () => {
    const faces = await Promise.all(
      ['400', '700'].map((w) =>
        document.fonts.load(`${w} 15px "JetBrains Mono NL"`).catch(() => []),
      ),
    );
    return faces.flat().map((f) => `${f.family.replaceAll('"', '')} ${f.weight}`);
  });

  expect.soft(loaded.sort()).toEqual(['JetBrains Mono NL 400', 'JetBrains Mono NL 700']);

  // Byte-identical files keep the block elements (U+2580 to U+259F) the banner needs.
  const fonts = responses.filter((r) => r.request().resourceType() === 'font');
  const served = await Promise.all(fonts.map(async (r) => sha256(await r.body())));
  const originals = await Promise.all(
    ['Regular', 'Bold'].map(async (weight) => {
      const file = new URL(
        `../design_assets/fonts/JetBrainsMonoNL-${weight}.woff2`,
        import.meta.url,
      );
      return sha256(await readFile(file));
    }),
  );
  expect.soft(served.sort()).toEqual(originals.sort());

  // No CDN for fonts (SPEC §2) and no third-party requests at all.
  const origin = new URL(page.url()).origin;
  const elsewhere = requested.filter((url) => new URL(url).origin !== origin);
  expect.soft(elsewhere).toEqual([]);
});
