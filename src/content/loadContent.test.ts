import { describe, expect, it } from 'vitest';
import { helpCommands } from '../commands/help.ts';
import { ContentError, loadContent, type ContentFiles } from './loadContent.ts';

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

    expect(content.home).toEqual({ tagline: 'I help teams.', commands: [] });
    // Headings shift down a level: the screen's own title is the h2.
    expect(content.about).toEqual({
      title: 'about',
      html: '<p>Bio.</p>\n<h3>how I work</h3>\n<p>Like this.</p>\n',
      next: [],
      download: undefined,
    });
    expect(content.cv).toEqual({
      title: 'cv',
      html: '<p>Summary.</p>\n',
      next: [],
      download: undefined,
    });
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
      help: undefined,
      lists: undefined,
      cvPdf: false,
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
      html: '<p>agile body</p>\n',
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
        html: '<p>About Acme Media.</p>\n',
        projects: [
          {
            slug: 'billing-rebuild',
            client: 'acme-media',
            title: 'Billing rebuild',
            year: '2024',
            role: 'Lead',
            order: 1,
            services: ['agile'],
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
        html: '<p>On teams text</p>\n',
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

    // Each section is rendered to HTML for the case study.
    expect(full?.sections).toEqual({
      problem: '<p>Slow releases.</p>\n',
      whatIDid: '<ul>\n<li>Pipelines</li>\n<li>Coaching</li>\n</ul>\n',
      outcome: '<p>Weekly releases.</p>\n',
    });
    expect(partial?.sections).toEqual({ outcome: '<p>Done.</p>\n' });
  });

  it("reads a client's logo from its folder", () => {
    const content = loadContent({
      'clients/acme/index.md': client('Acme', 1, 'logo: logo.txt\n'),
      'clients/acme/logo.txt': ' /\\\n/__\\\n',
    });

    expect(content.clients[0]?.logo).toBe(' /\\\n/__\\');
  });
});

describe('loadContent validation', () => {
  const problemsIn = (files: ContentFiles) => {
    try {
      loadContent(files);
    } catch (error) {
      if (error instanceof ContentError) return error.problems;
      throw error;
    }
    return [];
  };

  it('reports every problem at once, each naming its file', () => {
    const problems = problemsIn({
      'home.md': 'no front matter',
      'services/agile.md': '---\nname: agile\norder: first\n---\n',
      'writing/post.md': '---\ntitle: Post\nsummary: S\n---\n',
    });

    expect(problems).toEqual([
      'home.md: no front matter (the file must start with ---)',
      'services/agile.md: "order" must be a number',
      'services/agile.md: missing "summary"',
      'writing/post.md: missing "date"',
    ]);
  });

  it('puts every problem in the error message', () => {
    expect(() => loadContent({ 'cv.md': '---\n---\n' })).toThrow(
      'design_assets/content/ has 1 problem(s):\n  - cv.md: missing "title"',
    );
  });

  it('rejects a project service that is not a loaded service', () => {
    expect(
      problemsIn({
        ...services,
        'services/culture.md': service('culture', 3, 'draft: true\n'),
        'clients/acme/index.md': client('Acme', 1),
        'clients/acme/projects/x.md': project('X', 1, { services: 'agile, culture, dancing' }),
      }),
    ).toEqual([
      'clients/acme/projects/x.md: unknown service "culture" (known: agile, engineering)',
      'clients/acme/projects/x.md: unknown service "dancing" (known: agile, engineering)',
    ]);
  });

  it('rejects a service whose name differs from its file name', () => {
    expect(problemsIn({ 'services/agile.md': service('Agile', 1) })).toEqual([
      'services/agile.md: "name" is "Agile" but must match the file name, "agile"',
    ]);
  });

  it('rejects an article date that is not YYYY-MM-DD', () => {
    expect(problemsIn({ 'writing/post.md': article('Post', '3 March 2026') })).toEqual([
      'writing/post.md: "date" must be YYYY-MM-DD, not "3 March 2026"',
    ]);
  });

  it('rejects slugs that are not lowercase words joined by hyphens', () => {
    expect(
      problemsIn({
        'clients/Acme Media/index.md': client('Acme', 1),
        'writing/on_teams.md': article('On teams', '2026-01-01'),
      }),
    ).toEqual([
      'clients/Acme Media/index.md: "Acme Media" must be lowercase words joined by hyphens, like acme-media',
      'writing/on_teams.md: "on_teams" must be lowercase words joined by hyphens, like acme-media',
    ]);
  });

  it('rejects a logo file that does not exist', () => {
    expect(problemsIn({ 'clients/acme/index.md': client('Acme', 1, 'logo: logo.txt\n') })).toEqual([
      'clients/acme/index.md: logo file "logo.txt" not found in clients/acme/',
    ]);
  });

  it('rejects projects whose client has no index.md, but not those of a draft client', () => {
    expect(
      problemsIn({
        ...services,
        'clients/ghost/projects/x.md': project('X', 1),
        'clients/hidden/index.md': client('Hidden', 1, 'draft: true\n'),
        'clients/hidden/projects/y.md': project('Y', 1),
      }),
    ).toEqual(['clients/ghost/projects/x.md: client "ghost" has no clients/ghost/index.md']);
  });
});

describe('loadContent edge cases', () => {
  it("ignores a draft client's projects entirely, even unfinished ones", () => {
    const content = loadContent({
      ...services,
      'clients/hidden/index.md': client('Hidden', 1, 'draft: true\n'),
      'clients/hidden/projects/wip.md': '---\ntitle: Work in progress\n---\n',
    });

    expect(content.clients).toEqual([]);
  });

  it('does not check the file name of a draft', () => {
    expect(
      loadContent({ 'writing/My Draft.md': article('Draft', '2026-01-01', 'draft: true\n') })
        .articles,
    ).toEqual([]);
  });

  it('rejects an order that is not a finite number', () => {
    expect(() =>
      loadContent({ 'services/agile.md': service('agile', 1).replace('order: 1', 'order: .nan') }),
    ).toThrow('services/agile.md: "order" must be a number');
  });

  it('rejects an article date that does not exist', () => {
    expect(() => loadContent({ 'writing/post.md': article('Post', '2026-02-30') })).toThrow(
      'writing/post.md: "date" must be YYYY-MM-DD, not "2026-02-30"',
    );
  });

  it('splits sections on real headings only, allowing closing hashes', () => {
    const body =
      '## The problem ##\n\nSlow.\n\n```\n## the outcome\n```\n\n## the outcome\n\nFast.\n';
    const content = loadContent({
      ...services,
      'clients/acme/index.md': client('Acme', 1),
      'clients/acme/projects/x.md': project('X', 1, { body }),
    });

    expect(content.clients[0]?.projects[0]?.sections).toEqual({
      problem: '<p>Slow.</p>\n<pre><code>## the outcome\n</code></pre>\n',
      outcome: '<p>Fast.</p>\n',
    });
  });
});

describe('loadContent and Windows line endings', () => {
  it('splits the sections of a project saved with CRLF line endings', () => {
    const body = '## the problem\r\n\r\nSlow.\r\n\r\n## the outcome\r\n\r\nFast.\r\n';
    const content = loadContent({
      ...services,
      'clients/acme/index.md': client('Acme', 1).replaceAll('\n', '\r\n'),
      'clients/acme/projects/x.md': project('X', 1, { body }).replaceAll(/\r?\n/g, '\r\n'),
    });

    expect(content.clients[0]?.projects[0]?.sections).toEqual({
      problem: '<p>Slow.</p>\n',
      outcome: '<p>Fast.</p>\n',
    });
  });
});

describe('loadContent home commands', () => {
  it("loads the home screen's command list, in order", () => {
    const content = loadContent({
      'home.md':
        '---\ntagline: Hi.\ncommands:\n  - command: about\n    description: Who I am\n  - command: cv\n    description: CV summary\n---\n',
    });

    expect(content.home).toEqual({
      tagline: 'Hi.',
      commands: [
        { command: 'about', description: 'Who I am' },
        { command: 'cv', description: 'CV summary' },
      ],
    });
  });

  it('treats a missing command list as empty', () => {
    expect(loadContent({ 'home.md': '---\ntagline: Hi.\n---\n' }).home?.commands).toEqual([]);
  });

  it('reports a command entry with a missing field', () => {
    expect(() =>
      loadContent({ 'home.md': '---\ntagline: Hi.\ncommands:\n  - command: about\n---\n' }),
    ).toThrow('home.md commands[0]: missing "description"');
  });
});

describe('loadContent home commands left empty', () => {
  it('treats an empty commands: line as no commands', () => {
    expect(
      loadContent({ 'home.md': '---\ntagline: Hi.\ncommands:\n---\n' }).home?.commands,
    ).toEqual([]);
  });
});

describe('loadContent pages', () => {
  it("reads about.md's next commands", () => {
    const content = loadContent({
      'about.md': '---\ntitle: about\nnext: [services, contact]\n---\n\nBio.\n',
    });

    expect(content.about?.next).toEqual(['services', 'contact']);
  });

  it("reads cv.md's download line", () => {
    const content = loadContent({ 'cv.md': '---\ntitle: cv\ndownload: Get the PDF\n---\n' });

    expect(content.cv?.download).toBe('Get the PDF');
  });

  it('rejects next when it is not a list of commands', () => {
    expect(() => loadContent({ 'about.md': '---\ntitle: about\nnext: services\n---\n' })).toThrow(
      'about.md: "next" must be a list of one or more names',
    );
  });
});

describe('loadContent next commands', () => {
  it('accepts an empty next list', () => {
    expect(loadContent({ 'about.md': '---\ntitle: about\nnext: []\n---\n' }).about?.next).toEqual(
      [],
    );
  });

  it('rejects next entries that are not commands', () => {
    expect(() =>
      loadContent({
        ...services,
        'about.md': '---\ntitle: about\nnext: [services agile, servics]\n---\n',
      }),
    ).toThrow('about.md: "servics" in next is not a command');
  });

  it('rejects blank next entries', () => {
    expect(() =>
      loadContent({ 'about.md': '---\ntitle: about\nnext: [about, "", "  "]\n---\n' }),
    ).toThrow('about.md: "" in next is not a command');
  });

  it('reads next only for about', () => {
    expect(loadContent({ 'cv.md': '---\ntitle: cv\nnext: [about]\n---\n' }).cv?.next).toEqual([]);
  });
});

describe('loadContent project sections, strictly', () => {
  const load = (body: string) =>
    loadContent({
      ...services,
      'clients/acme/index.md': client('Acme', 1),
      'clients/acme/projects/x.md': project('X', 1, { body }),
    });

  it('reports text that would not be shown: before the first heading or under another heading', () => {
    expect(() => load('Intro.\n\n## the problem\n\nSlow.\n\n## Approach\n\nThings.\n')).toThrow(
      /clients\/acme\/projects\/x\.md: text before the first section is not shown[\s\S]*clients\/acme\/projects\/x\.md: "Approach" is not a section/,
    );
  });

  it('reports a section heading used twice', () => {
    expect(() => load('## the problem\n\nOne.\n\n## the problem\n\nTwo.\n')).toThrow(
      'clients/acme/projects/x.md: "the problem" appears twice',
    );
  });

  it('recognises section headings indented by up to three spaces', () => {
    expect(
      load('## the problem\n\nSlow.\n\n   ## the outcome\n\nFast.\n').clients[0]?.projects[0]
        ?.sections,
    ).toEqual({
      problem: '<p>Slow.</p>\n',
      outcome: '<p>Fast.</p>\n',
    });
  });

  it('keeps the indentation of a section that starts with an indented code block', () => {
    expect(load('## what I did\n\n    npm run build\n').clients[0]?.projects[0]?.sections).toEqual({
      whatIDid: '<pre><code>npm run build\n</code></pre>\n',
    });
  });

  it('resolves reference links defined anywhere in the body, including before the sections', () => {
    const sections = load(
      '[r]: https://example.com/r\n\n## the problem\n\nSee [the report][r] and [docs][d].\n\n## the outcome\n\nDone.\n\n[d]: https://example.com/d\n',
    ).clients[0]?.projects[0]?.sections;

    expect(sections?.problem).toBe(
      '<p>See <a href="https://example.com/r">the report</a> and <a href="https://example.com/d">docs</a>.</p>\n',
    );
    expect(sections?.outcome).toBe('<p>Done.</p>\n');
  });

  it('accepts a reference definition whose title is on the next line', () => {
    const sections = load(
      '[r]: https://example.com/r\n    "Report"\n\n## the problem\n\nSee [it][r].\n',
    ).clients[0]?.projects[0]?.sections;

    expect(sections?.problem).toBe(
      '<p>See <a href="https://example.com/r" title="Report">it</a>.</p>\n',
    );
  });

  it('keeps definition-like text inside a paragraph', () => {
    const sections = load('## the problem\n\nUse the flag\n[option]: https://example.com\n')
      .clients[0]?.projects[0]?.sections;

    expect(sections?.problem).toBe(
      '<p>Use the flag\n[option]: <a href="https://example.com">https://example.com</a></p>\n',
    );
  });

  it('puts headings inside a section below the section heading', () => {
    expect(load('## what I did\n\n# Phase 1\n\nWork.\n').clients[0]?.projects[0]?.sections).toEqual(
      {
        whatIDid: '<h4>Phase 1</h4>\n<p>Work.</p>\n',
      },
    );
  });

  it('only closes a code fence with a matching fence, allowing indented fences', () => {
    const body =
      '## the problem\n\n````md\n~~~\n## the outcome\n```\n````\n\n  ```\n## the outcome\n  ```\n';

    const sections = load(body).clients[0]?.projects[0]?.sections;

    expect(Object.keys(sections ?? {})).toEqual(['problem']);
  });
});

describe('loadContent help', () => {
  const all = helpCommands;
  const helpFile = (commands: string[], extra = '') =>
    `---\ncommands:\n${commands.map((c) => `  "${c}": Shows ${c}`).join('\n')}\nkeys: Complete and recall\n${extra}---\n\nA *footnote*.\n`;

  it('reads a description for each command, the keys line and the footnote', () => {
    const help = loadContent({ 'help.md': helpFile(all) }).help;

    expect(help?.shows['services <name>']).toBe('Shows services <name>');
    expect(help?.keys).toBe('Complete and recall');
    expect(help?.html).toBe('<p>A <em>footnote</em>.</p>\n');
  });

  it('names a bad entry, without a false problem for every command', () => {
    const file = helpFile(all).replace('"home": Shows home', '"home":');

    expect(() => loadContent({ 'help.md': file })).toThrow(
      /^design_assets\/content\/ has 1 problem\(s\):\n {2}- help\.md: the description of "home" must be text$/,
    );
  });

  it('reports commands without a description, and descriptions of commands that do not exist', () => {
    expect(() =>
      loadContent({ 'help.md': helpFile([...all.filter((c) => c !== 'back'), 'dance']) }),
    ).toThrow(/help\.md: no description for "back"[\s\S]*help\.md: "dance" is not a command/);
  });
});

describe('loadContent lists', () => {
  const list = (name: string) =>
    `${name}:\n  intro: "{count} ${name}. Tap one."\n  footnote: ${name} footnote\n  empty: No ${name} yet.\n`;
  const listsFile = (body: string) =>
    `---\n${body.replace(/^clients:\n/m, 'clients:\n  projects: "{count project|projects}"\n')}---\n`;

  it('reads an intro, a footnote and an empty line for each list', () => {
    const lists = loadContent({
      'lists.md': listsFile(list('services') + list('clients') + list('writing')),
    }).lists;

    expect(lists?.clients).toEqual({
      intro: '{count} clients. Tap one.',
      footnote: 'clients footnote',
      empty: 'No clients yet.',
      projects: '{count project|projects}',
    });
    expect(lists?.services.empty).toBe('No services yet.');
    expect(lists?.writing.footnote).toBe('writing footnote');
  });

  it('reports a missing list or field by name', () => {
    const file = listsFile(list('services') + list('clients'))
      .replace(/ {2}empty: No clients.*\n/, '')
      .replace(/ {2}projects: .*\n/, '');

    expect(() => loadContent({ 'lists.md': file })).toThrow(
      /lists\.md clients: missing "empty"[\s\S]*lists\.md clients: missing "projects"[\s\S]*lists\.md: missing "writing"/,
    );
  });
});

describe('loadContent cv.pdf', () => {
  it('notes whether the CV PDF is in the content folder', () => {
    expect(loadContent({ 'cv.pdf': '' }).cvPdf).toBe(true);
    expect(loadContent({}).cvPdf).toBe(false);
  });
});

describe('loadContent trust boundary', () => {
  const page = (body: string) => `---\ntitle: about\n---\n\n${body}\n`;
  const contact = (href: string) =>
    `---\nlinks:\n  - label: web\n    text: example\n    href: "${href}"\n---\n`;
  const fails = (files: ContentFiles) => {
    try {
      loadContent(files);
    } catch (error) {
      return error instanceof ContentError ? error.problems : [String(error)];
    }
    return [];
  };

  it.each(['https://example.com', 'mailto:me@example.com', 'tel:+441234567890', '/about'])(
    'accepts the contact link %s',
    (href) => {
      expect(fails({ 'contact.md': contact(href) })).toEqual([]);
    },
  );

  it.each([
    'javascript:alert(1)',
    'http://example.com',
    'data:text/html,hi',
    '//evil.example',
    'https:evil.example',
    '//site.invalid/path',
    '///site.invalid/path',
    'about',
  ])('rejects the contact link %s, naming the file and link', (href) => {
    expect(fails({ 'contact.md': contact(href) })).toEqual([
      `contact.md links[0]: link "${href}" must start https:, mailto: or tel:, or be a path on this site`,
    ]);
  });

  // Written as YAML double-quoted strings, where \\ is a backslash and \t a tab.
  it.each([
    ['/\\\\evil.example', '/\\evil.example'],
    ['/\\t/evil.example', '/\t/evil.example'],
  ])(
    'rejects the contact link written %j, which browsers read as another site',
    (written, href) => {
      expect(fails({ 'contact.md': contact(written) })).toEqual([
        `contact.md links[0]: link "${href}" must start https:, mailto: or tel:, or be a path on this site`,
      ]);
    },
  );

  it('holds links and images in bodies to the same rule', () => {
    const body =
      '[ok](https://example.com) [here](/clients) [top](#top) [bad](javascript:alert(1)) ![pic](http://example.com/a.png)';

    expect(fails({ 'about.md': page(body) })).toEqual([
      'about.md: link "javascript:alert(1)" must start https:, mailto: or tel:, or be a path on this site',
      'about.md: link "http://example.com/a.png" must start https:, mailto: or tel:, or be a path on this site',
    ]);
  });

  it('refuses character references in a link, which the browser would decode', () => {
    expect(fails({ 'about.md': page('[x](/&#47;evil.example) [y](/&#x5C;evil.example)') })).toEqual(
      [
        'about.md: link "/&#47;evil.example" must start https:, mailto: or tel:, or be a path on this site',
        'about.md: link "/&#x5C;evil.example" must start https:, mailto: or tel:, or be a path on this site',
      ],
    );
  });

  it('refuses protocol-relative links in bodies too', () => {
    expect(
      fails({ 'about.md': page('[x](//site.invalid/path) ![y](///site.invalid/a.png)') }),
    ).toEqual([
      'about.md: link "//site.invalid/path" must start https:, mailto: or tel:, or be a path on this site',
      'about.md: link "///site.invalid/a.png" must start https:, mailto: or tel:, or be a path on this site',
    ]);
  });

  it('quotes a bare www. address as written, with how to fix it', () => {
    expect(fails({ 'about.md': page('See www.example.com for more.') })).toEqual([
      'about.md: link "www.example.com" must start https:, mailto: or tel:, or be a path on this site (write https://www.example.com)',
    ]);
  });

  it('does not check bodies the site never shows', () => {
    const notes = '---\ntagline: Hi.\n---\n\n<!-- a note to self -->\n';

    expect(fails({ 'home.md': notes })).toEqual([]);
  });

  it('says how to write a placeholder that reads as a tag', () => {
    expect(fails({ 'about.md': page('Type clients <client> to see one.') })).toEqual([
      'about.md: raw HTML is not allowed in content: "<client>" (put a placeholder like <name> in backticks)',
    ]);
  });

  it.each([
    ['a block', '<script>alert(1)</script>'],
    ['inline', 'Hi <img src=x onerror=alert(1)> there'],
    ['a comment', '<!-- note -->'],
  ])('rejects raw HTML in a body: %s', (_, body) => {
    expect(fails({ 'about.md': page(body) })).toEqual([
      expect.stringMatching(/^about\.md: raw HTML is not allowed in content: "</),
    ]);
  });

  it('checks every kind of body: services, clients, projects and articles', () => {
    const problems = fails({
      ...services,
      'services/agile.md': service('agile', 1).replace('agile body', '<b>agile</b>'),
      'clients/acme/index.md': client('Acme', 1).replace('About Acme.', '[x](javascript:x)'),
      'clients/acme/projects/site.md': project('Site', 1, { body: '## the problem\n\n<i>x</i>\n' }),
      'writing/note.md': article('Note', '2026-01-01').replace('Note text', '<u>x</u>'),
    });

    expect(problems.map((p) => p.split(':')[0]).sort()).toEqual([
      'clients/acme/index.md',
      'clients/acme/projects/site.md',
      'services/agile.md',
      'writing/note.md',
    ]);
  });
});
