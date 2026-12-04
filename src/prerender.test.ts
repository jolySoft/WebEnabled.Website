import { describe, expect, it } from 'vitest';
import { outputFile, prerenderPage } from './prerender.ts';

const template =
  '<!doctype html><html><head><title>Web3nabled</title></head><body><div id="root"></div></body></html>';

describe('outputFile', () => {
  it.each([
    ['/', 'index.html'],
    ['/about', 'about.html'],
    ['/clients/acme', 'clients/acme.html'],
    ['/clients/acme/billing-rebuild', 'clients/acme/billing-rebuild.html'],
  ])('writes %s to %s', (path, file) => {
    expect(outputFile(path)).toBe(file);
  });
});

describe('prerenderPage', () => {
  it("puts the screen's markup, path and title into the template", () => {
    const page = prerenderPage(template, {
      path: '/about',
      title: 'about · Web3nabled',
      html: '<main>About me</main>',
    });

    expect(page).toBe(
      '<!doctype html><html><head><title>about · Web3nabled</title></head><body><div id="root" data-path="/about"><main>About me</main></div></body></html>',
    );
  });

  it('escapes the title and path', () => {
    const page = prerenderPage(template, { path: '/a"b', title: 'R&D <x>', html: '' });

    expect(page).toContain('<title>R&amp;D &lt;x&gt;</title>');
    expect(page).toContain('data-path="/a&quot;b"');
  });

  it("writes $ patterns in content as they are, not as replace()'s special patterns", () => {
    const page = prerenderPage(template, {
      path: '/',
      title: 'Costs $$',
      html: "<p>$& and $' and $`</p>",
    });

    expect(page).toContain('<title>Costs $$</title>');
    expect(page).toContain("<p>$& and $' and $`</p>");
  });

  it('adds ordinary links to every page, shown only without JavaScript', () => {
    const page = prerenderPage(template, { path: '/', title: 'Web3nabled', html: '' }, [
      { path: '/', label: 'home' },
      { path: '/clients/acme', label: 'clients acme' },
    ]);

    expect(page).toContain(
      '<noscript><nav class="all-pages" aria-label="All pages"><ul><li><a href="/">home</a></li><li><a href="/clients/acme">clients acme</a></li></ul></nav></noscript></body>',
    );
  });

  it('refuses a template without the root or title it fills', () => {
    expect(() => prerenderPage('<html></html>', { path: '/', title: '', html: '' })).toThrow(
      'index.html has no <div id="root"></div> or <title>',
    );
  });
});
