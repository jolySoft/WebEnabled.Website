import { describe, expect, it } from 'vitest';
import { loadContent, type ContentFiles } from './loadContent.ts';

// Fixtures are built here, never read from design_assets/content/.
const service = (name: string, order: number, extra = '') =>
  `---\nname: ${name}\norder: ${order}\nsummary: ${name} summary\n${extra}---\n\n${name} body\n`;

const client = (name: string, order: number, extra = '') =>
  `---\nname: ${name}\nsector: Media\nyears: 2023 to 2025\nrole: Lead\norder: ${order}\n${extra}---\n\nAbout ${name}.\n`;

const project = (
  title: string,
  order: number,
  { extra = '', body = '', services = 'agile' } = {},
) =>
  `---\ntitle: ${title}\nyear: 2024\nrole: Lead\nservices: [${services}]\norder: ${order}\n${extra}---\n\n${body}`;

const article = (title: string, date: string, extra = '') =>
  `---\ntitle: ${title}\ndate: ${date}\nsummary: ${title} summary\n${extra}---\n\n${title} text\n`;

const services: ContentFiles = {
  'services/agile.md': service('agile', 1),
  'services/engineering.md': service('engineering', 2),
};

describe('loadContent', () => {
  it('loads the single-file screens', () => {
    const content = loadContent({
      'home.md': '---\ntagline: I help teams.\n---\n',
      'about.md': '---\ntitle: about\n---\n\nBio.\n\n## how I work\n\nLike this.\n',
      'cv.md': '---\ntitle: cv\n---\n\nSummary.\n',
      'contact.md':
        '---\nlinks:\n  - label: email\n    text: me@example.com\n    href: mailto:me@example.com\n---\n',
    });

    expect(content.home).toEqual({ tagline: 'I help teams.' });
    expect(content.about).toEqual({ title: 'about', body: 'Bio.\n\n## how I work\n\nLike this.' });
    expect(content.cv).toEqual({ title: 'cv', body: 'Summary.' });
    expect(content.contact).toEqual({
      links: [{ label: 'email', text: 'me@example.com', href: 'mailto:me@example.com' }],
    });
  });

  it('leaves missing screens undefined and lists empty', () => {
    expect(loadContent({})).toEqual({
      home: undefined,
      about: undefined,
      cv: undefined,
      contact: undefined,
      services: [],
      clients: [],
      articles: [],
    });
  });

  it('loads services, clients, projects and articles with slugs from their names', () => {
    const content = loadContent({
      ...services,
      'clients/acme-media/index.md': client('Acme Media', 1),
      'clients/acme-media/projects/billing-rebuild.md': project('Billing rebuild', 1),
      'writing/on-teams.md': article('On teams', '2026-02-03'),
    });

    expect(content.services.map((s) => s.slug)).toEqual(['agile', 'engineering']);
    expect(content.services[0]).toEqual({
      slug: 'agile',
      name: 'agile',
      order: 1,
      summary: 'agile summary',
      body: 'agile body',
    });
    expect(content.clients).toEqual([
      {
        slug: 'acme-media',
        name: 'Acme Media',
        sector: 'Media',
        years: '2023 to 2025',
        role: 'Lead',
        order: 1,
        logo: undefined,
        body: 'About Acme Media.',
        projects: [
          {
            slug: 'billing-rebuild',
            client: 'acme-media',
            title: 'Billing rebuild',
            year: '2024',
            role: 'Lead',
            order: 1,
            services: ['agile'],
            body: '',
            sections: {},
          },
        ],
      },
    ]);
    expect(content.articles).toEqual([
      {
        slug: 'on-teams',
        title: 'On teams',
        date: '2026-02-03',
        summary: 'On teams summary',
        body: 'On teams text',
      },
    ]);
  });

  it('ignores underscore-prefixed files and folders, drafts, and files it does not know', () => {
    const content = loadContent({
      ...services,
      'README.md': '# Content\n',
      'services/_template.md': service('template', 9),
      'services/culture.md': service('culture', 3, 'draft: true\n'),
      'clients/_example/index.md': client('Example', 1),
      'clients/_example/projects/thing.md': project('Thing', 1),
      'clients/hidden/index.md': client('Hidden', 2, 'draft: true\n'),
      'clients/hidden/projects/secret.md': project('Secret', 1),
      'clients/shown/index.md': client('Shown', 3),
      'clients/shown/projects/_draft.md': project('Draft', 1),
      'clients/shown/projects/wip.md': project('WIP', 2, { extra: 'draft: true\n' }),
      'writing/_example-article.md': article('Example', '2026-01-01'),
      'writing/unfinished.md': article('Unfinished', '2026-01-01', 'draft: true\n'),
    });

    expect(content.services.map((s) => s.slug)).toEqual(['agile', 'engineering']);
    expect(content.clients.map((c) => c.slug)).toEqual(['shown']);
    expect(content.clients[0]?.projects).toEqual([]);
    expect(content.articles).toEqual([]);
  });

  it('sorts by order with the slug breaking ties, and articles newest first', () => {
    const content = loadContent({
      'services/zeta.md': service('zeta', 1),
      'services/beta.md': service('beta', 2),
      'services/alpha.md': service('alpha', 2),
      'clients/second/index.md': client('Second', 2),
      'clients/first/index.md': client('First', 1),
      'clients/first/projects/later.md': project('Later', 2, { services: 'zeta' }),
      'clients/first/projects/sooner.md': project('Sooner', 1, { services: 'zeta' }),
      'writing/old.md': article('Old', '2025-12-31'),
      'writing/new.md': article('New', '2026-03-01'),
      'writing/mid.md': article('Mid', '2026-01-15'),
    });

    expect(content.services.map((s) => s.slug)).toEqual(['zeta', 'alpha', 'beta']);
    expect(content.clients.map((c) => c.slug)).toEqual(['first', 'second']);
    expect(content.clients[0]?.projects.map((p) => p.slug)).toEqual(['sooner', 'later']);
    expect(content.articles.map((a) => a.slug)).toEqual(['new', 'mid', 'old']);
  });

  it("splits a project's body into its three sections, any of which may be missing", () => {
    const body =
      '## the problem\n\nSlow releases.\n\n## what I did\n\n- Pipelines\n- Coaching\n\n## the outcome\n\nWeekly releases.\n';
    const content = loadContent({
      ...services,
      'clients/acme/index.md': client('Acme', 1),
      'clients/acme/projects/full.md': project('Full', 1, { body }),
      'clients/acme/projects/partial.md': project('Partial', 2, {
        body: '## the outcome\n\nDone.\n',
      }),
    });
    const [full, partial] = content.clients[0]?.projects ?? [];

    expect(full?.sections).toEqual({
      problem: 'Slow releases.',
      whatIDid: '- Pipelines\n- Coaching',
      outcome: 'Weekly releases.',
    });
    expect(partial?.sections).toEqual({ outcome: 'Done.' });
  });

  it("reads a client's logo from its folder", () => {
    const content = loadContent({
      'clients/acme/index.md': client('Acme', 1, 'logo: logo.txt\n'),
      'clients/acme/logo.txt': ' /\\\n/__\\\n',
    });

    expect(content.clients[0]?.logo).toBe(' /\\\n/__\\');
  });
});
