import { parseFrontMatter } from './frontMatter.ts';
import type {
  Article,
  Client,
  Contact,
  Content,
  Home,
  Page,
  Project,
  ProjectSections,
  Service,
} from './types.ts';

/** Content files keyed by their path relative to the content folder, using `/`. */
export type ContentFiles = Record<string, string>;

/** Every problem found in the content, each prefixed with its file's path. */
export class ContentError extends Error {
  readonly problems: string[];

  constructor(problems: string[]) {
    super(
      `design_assets/content/ has ${problems.length} problem(s):\n` +
        problems.map((p) => `  - ${p}`).join('\n'),
    );
    this.name = 'ContentError';
    this.problems = problems;
  }
}

/** Reads typed fields from one file's front matter, recording problems against its path. */
class Fields {
  constructor(
    private readonly path: string,
    private readonly data: Record<string, unknown>,
    private readonly problems: string[],
  ) {}

  problem(message: string) {
    this.problems.push(`${this.path}: ${message}`);
  }

  private missing(key: string, kind: string) {
    const value = this.data[key];
    this.problem(value === undefined ? `missing "${key}"` : `"${key}" must be ${kind}`);
  }

  /** Non-empty text. Numbers are accepted and kept as text, for fields like `year: 2024`. */
  text(key: string): string {
    const value = this.data[key];
    if (typeof value === 'number') return String(value);
    if (typeof value === 'string' && value.trim() !== '') return value;
    this.missing(key, 'text');
    return '';
  }

  optionalText(key: string): string | undefined {
    return this.data[key] === undefined ? undefined : this.text(key);
  }

  number(key: string): number {
    const value = this.data[key];
    if (typeof value === 'number') return value;
    this.missing(key, 'a number');
    return 0;
  }

  textList(key: string): string[] {
    const value = this.data[key];
    if (Array.isArray(value) && value.length > 0 && value.every((v) => typeof v === 'string')) {
      return value;
    }
    this.missing(key, 'a list of one or more names');
    return [];
  }

  /** A list of mappings, each read with its own Fields. */
  list(key: string): Fields[] {
    const value = this.data[key];
    if (Array.isArray(value) && value.every((v) => typeof v === 'object' && v !== null)) {
      return value.map(
        (item, i) =>
          new Fields(`${this.path} ${key}[${i}]`, item as Record<string, unknown>, this.problems),
      );
    }
    this.missing(key, 'a list');
    return [];
  }
}

interface Entry {
  fields: Fields;
  body: string;
}

const sectionKeys: Record<string, keyof ProjectSections> = {
  'the problem': 'problem',
  'what i did': 'whatIDid',
  'the outcome': 'outcome',
};

function projectSections(body: string): ProjectSections {
  // ['text before', 'heading', 'text', 'heading', 'text', ...]
  const parts = body.split(/^## +(.+?)[ \t]*$/m);
  const sections: ProjectSections = {};
  for (let i = 1; i < parts.length; i += 2) {
    const key = sectionKeys[(parts[i] ?? '').toLowerCase()];
    if (key) sections[key] = (parts[i + 1] ?? '').trim();
  }
  return sections;
}

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const datePattern = /^\d{4}-\d{2}-\d{2}$/;

const byOrder = (a: { order: number; slug: string }, b: { order: number; slug: string }) =>
  a.order - b.order || a.slug.localeCompare(b.slug);

/**
 * Builds the site's content from the files in design_assets/content/. Files and
 * folders starting with `_`, files with `draft: true`, and unknown files are
 * ignored. Throws a ContentError listing every problem found.
 */
export function loadContent(files: ContentFiles): Content {
  const problems: string[] = [];

  function read(path: string): Entry | undefined {
    const file = files[path];
    if (file === undefined) return undefined;
    try {
      const { data, body } = parseFrontMatter(file);
      if (data.draft === true) return undefined;
      return { fields: new Fields(path, data, problems), body };
    } catch (error) {
      problems.push(`${path}: ${(error as Error).message}`);
      return undefined;
    }
  }

  const paths = Object.keys(files)
    .filter((path) => !path.split('/').some((part) => part.startsWith('_')))
    .sort();
  const matching = (pattern: RegExp) =>
    paths.flatMap((path) => {
      const match = pattern.exec(path);
      if (!match) return [];
      const slugs = match.slice(1) as string[];
      // The item's own name; a project's client folder is checked with the client.
      const own = slugs.at(-1) ?? '';
      if (!slugPattern.test(own)) {
        problems.push(
          `${path}: "${own}" must be lowercase words joined by hyphens, like acme-media`,
        );
      }
      return [{ path, slugs }];
    });

  const page = (path: string): Page | undefined => {
    const entry = read(path);
    return entry && { title: entry.fields.text('title'), body: entry.body };
  };

  const about = page('about.md');
  const cv = page('cv.md');
  const homeEntry = read('home.md');
  const home: Home | undefined = homeEntry && { tagline: homeEntry.fields.text('tagline') };

  const contactEntry = read('contact.md');
  const contact: Contact | undefined = contactEntry && {
    links: contactEntry.fields.list('links').map((link) => ({
      label: link.text('label'),
      text: link.text('text'),
      href: link.text('href'),
    })),
  };

  const services: Service[] = matching(/^services\/([^/]+)\.md$/).flatMap(({ path, slugs }) => {
    const entry = read(path);
    if (!entry) return [];
    const { fields, body } = entry;
    const [slug = ''] = slugs;
    const name = fields.text('name');
    if (name && name !== slug) {
      fields.problem(`"name" is "${name}" but must match the file name, "${slug}"`);
    }
    return [
      {
        slug,
        name,
        order: fields.number('order'),
        summary: fields.text('summary'),
        body,
      },
    ];
  });

  const projects: Project[] = matching(/^clients\/([^/]+)\/projects\/([^/]+)\.md$/).flatMap(
    ({ path, slugs }) => {
      const entry = read(path);
      if (!entry) return [];
      const { fields, body } = entry;
      const [client = '', slug = ''] = slugs;
      const index = `clients/${client}/index.md`;
      // A draft client's index.md is still in files; its projects are dropped with it.
      if (!(index in files)) fields.problem(`client "${client}" has no ${index}`);
      const projectServices = fields.textList('services');
      const known = services.map((s) => s.slug);
      for (const name of projectServices.filter((n) => !known.includes(n))) {
        fields.problem(`unknown service "${name}" (known: ${known.join(', ')})`);
      }
      return [
        {
          slug,
          client,
          title: fields.text('title'),
          year: fields.text('year'),
          role: fields.text('role'),
          order: fields.number('order'),
          services: projectServices,
          body,
          sections: projectSections(body),
        },
      ];
    },
  );

  const clients: Client[] = matching(/^clients\/([^/]+)\/index\.md$/).flatMap(({ path, slugs }) => {
    const entry = read(path);
    if (!entry) return [];
    const { fields, body } = entry;
    const [slug = ''] = slugs;
    const logoFile = fields.optionalText('logo');
    const logo = logoFile && files[`clients/${slug}/${logoFile}`];
    if (logoFile && logo === undefined) {
      fields.problem(`logo file "${logoFile}" not found in clients/${slug}/`);
    }
    return [
      {
        slug,
        name: fields.text('name'),
        sector: fields.text('sector'),
        years: fields.text('years'),
        role: fields.text('role'),
        order: fields.number('order'),
        logo: logo?.replace(/\s+$/, ''),
        body,
        projects: projects.filter((p) => p.client === slug).sort(byOrder),
      },
    ];
  });

  const articles: Article[] = matching(/^writing\/([^/]+)\.md$/).flatMap(({ path, slugs }) => {
    const entry = read(path);
    if (!entry) return [];
    const { fields, body } = entry;
    const [slug = ''] = slugs;
    const date = fields.text('date');
    if (date && !datePattern.test(date)) fields.problem(`"date" must be YYYY-MM-DD, not "${date}"`);
    return [
      {
        slug,
        title: fields.text('title'),
        date,
        summary: fields.text('summary'),
        body,
      },
    ];
  });

  if (problems.length > 0) throw new ContentError(problems);

  return {
    home,
    about,
    cv,
    contact,
    services: services.sort(byOrder),
    clients: clients.sort(byOrder),
    articles: articles.sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug)),
  };
}
