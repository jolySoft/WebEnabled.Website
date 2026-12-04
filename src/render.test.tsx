// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { createRenderer } from './render.tsx';
import { contentWith } from './test/content.ts';

// No window or document here: the app must render without a browser.
const renderer = createRenderer(
  contentWith({
    home: { tagline: 'Fixture tagline.', commands: [] },
    about: { title: 'about', html: '<p>Fixture bio.</p>\n', next: [] },
    services: [
      { slug: 'agile', name: 'agile', order: 1, summary: '', html: '<p>Fixture agile.</p>\n' },
    ],
    clients: [
      {
        slug: 'acme',
        name: 'Acme',
        sector: 'Media',
        years: '2024',
        role: 'Lead',
        order: 1,
        logo: undefined,
        html: '',
        projects: [],
      },
    ],
  }),
);

// React's server output separates adjacent text with <!-- --> markers.
const text = (html: string) => html.replaceAll('<!-- -->', '');

describe('createRenderer', () => {
  it('lists every route the content defines', () => {
    expect(renderer.paths()).toEqual([
      '/',
      '/about',
      '/services',
      '/services/agile',
      '/clients',
      '/clients/acme',
      '/writing',
      '/contact',
      '/cv',
    ]);
  });

  it('renders a main-terminal route with its title, without a browser', () => {
    const page = renderer.page('/about');

    expect(page.title).toBe('about · Web3nabled');
    expect(page.html).toContain('Fixture bio.');
    expect(page.html).toContain('role="log"');
  });

  it('renders a tab route open over the home screen', () => {
    const page = renderer.page('/services/agile');

    expect(page.title).toBe('agile · services · Web3nabled');
    expect(page.html).toContain('Fixture tagline.');
    expect(page.html).toContain('Fixture agile.');
  });

  it('renders an unknown path as the unknown-command message', () => {
    const page = renderer.page('/404');

    expect(page.title).toBe('Web3nabled');
    expect(text(page.html)).toContain('Unknown command: 404.');
  });
});
