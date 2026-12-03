import { marked } from 'marked';
import { parseCommand } from '../commands/parseCommand.ts';
import { parseFrontMatter, type Parsed } from './frontMatter.ts';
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
  private readonly path: string;
  private readonly data: Record<string, unknown>;
  private readonly problems: string[];

  constructor(path: string, data: Record<string, unknown>, problems: string[]) {
    this.path = path;
    this.data = data;
    this.problems = problems;
  }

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
    if (typeof value === 'number' && Number.isFinite(value)) return value;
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

  /** A list of names that may be missing or empty. */
  optionalTextList(key: string): string[] {
    const value = this.data[key];
    if (value == null || (Array.isArray(value) && value.length === 0)) return [];
    return this.textList(key);
  }

  optionalList(key: string): Fields[] {
    // `commands:` with nothing under it is null in YAML.
    return this.data[key] == null ? [] : this.list(key);
  }
}

interface Entry {
  fields: Fields;
  body: string;
  /** The body as HTML, rendered once here for every model that shows it. */
  html: string;
}

/** Markdown to HTML at build time (ADR 0005). The content is the owner's, so it is trusted. */
/**
 * Markdown to HTML at build time (ADR 0005). Headings move down a level: the
 * page has one h1 and each screen's title is an h2. The content is the owner's,
 * so it is trusted.
 */
const toHtml = (markdown: string) =>
  marked
    .parse(markdown, { async: false })
    .replace(
      /<(\/?)h([1-5])\b/g,
      (_, slash: string, level: string) => `<${slash}h${Number(level) + 1}`,
    );

const sectionKeys: Record<string, keyof ProjectSections> = {
  'the problem': 'problem',
  'what i did': 'whatIDid',
  'the outcome': 'outcome',
};

function projectSections(body: string): ProjectSections {
  const sections: ProjectSections = {};
  let key: keyof ProjectSections | undefined;
  let lines: string[] = [];
  let fenced = false;
  const flush = () => {
    if (key) sections[key] = lines.join('\n').trim();
  };
  for (const line of body.split(/\r?\n/)) {
    if (/^(```|~~~)/.test(line)) fenced = !fenced;
    // A level-2 heading outside code, with optional closing hashes.
    const heading = fenced ? null : /^## +(.+?)(?:[ \t]+#+)?[ \t]*$/.exec(line);
    if (heading) {
      flush();
      key = sectionKeys[(heading[1] ?? '').toLowerCase()];
      lines = [];
    } else {
      lines.push(line);
    }
  }
  flush();
  return sections;
}

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** A real calendar date written YYYY-MM-DD. */
function isDate(text: string) {
  const date = new Date(`${text}T00:00:00Z`);
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(text) &&
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === text
  );
}

const byOrder = (a: { order: number; slug: string }, b: { order: number; slug: string }) =>
  a.order - b.order || a.slug.localeCompare(b.slug);

/**
 * Builds the site's content from the files in design_assets/content/. Files and
 * folders starting with `_`, files with `draft: true`, and unknown files are
 * ignored. Throws a ContentError listing every problem found.
 */
export function loadContent(files: ContentFiles): Content {
  const problems: string[] = [];
  const cache = new Map<string, Parsed | undefined>();

  /** Each file is parsed once; a parse failure is reported once and gives undefined. */
  function parse(path: string): Parsed | undefined {
    if (!cache.has(path)) {
      let parsed: Parsed | undefined;
      try {
        parsed = parseFrontMatter(files[path] ?? '');
      } catch (error) {
        problems.push(`${path}: ${(error as Error).message}`);
      }
      cache.set(path, parsed);
    }
    return cache.get(path);
  }

  const isDraft = (path: string) => path in files && parse(path)?.data.draft === true;

  function read(path: string): Entry | undefined {
    if (!(path in files)) return undefined;
    const parsed = parse(path);
    if (!parsed || parsed.data.draft === true) return undefined;
    const { data, body } = parsed;
    return { fields: new Fields(path, data, problems), body, html: toHtml(body) };
  }

  // Excluded like an underscore: a draft client's index.md hides its whole folder.
  // Sorted so problems are reported in a stable order.
  const paths = Object.keys(files)
    .filter((path) => !path.split('/').some((part) => part.startsWith('_')))
    .filter((path) => {
      const client = /^clients\/([^/]+)\//.exec(path)?.[1];
      return !client || !isDraft(`clients/${client}/index.md`);
    })
    .sort();

  /** Builds one item per file matching `pattern`, skipping drafts and unreadable files. */
  function collect<T>(pattern: RegExp, build: (entry: Entry, slugs: string[]) => T): T[] {
    return paths.flatMap((path) => {
      const match = pattern.exec(path);
      if (!match) return [];
      const slugs = match.slice(1) as string[];
      const entry = read(path);
      if (!entry) return [];
      // The item's own name; a project's client folder is checked with the client.
      const own = slugs.at(-1) ?? '';
      if (!slugPattern.test(own)) {
        entry.fields.problem(`"${own}" must be lowercase words joined by hyphens, like acme-media`);
      }
      return [build(entry, slugs)];
    });
  }

  const page = (path: string): Page | undefined => {
    const entry = read(path);
    return (
      entry && {
        title: entry.fields.text('title'),
        html: entry.html,
        // Only about has a "next" row (reference/html/about.html).
        next: path === 'about.md' ? entry.fields.optionalTextList('next') : [],
      }
    );
  };

  const about = page('about.md');
  const cv = page('cv.md');
  const homeEntry = read('home.md');
  const home: Home | undefined = homeEntry && {
    tagline: homeEntry.fields.text('tagline'),
    commands: homeEntry.fields.optionalList('commands').map((entry) => ({
      command: entry.text('command'),
      description: entry.text('description'),
    })),
  };

  const contactEntry = read('contact.md');
  const contact: Contact | undefined = contactEntry && {
    links: contactEntry.fields.list('links').map((link) => ({
      label: link.text('label'),
      text: link.text('text'),
      href: link.text('href'),
    })),
  };

  const services = collect(/^services\/([^/]+)\.md$/, ({ fields, body }, [slug = '']): Service => {
    const name = fields.text('name');
    if (name && name !== slug) {
      fields.problem(`"name" is "${name}" but must match the file name, "${slug}"`);
    }
    return { slug, name, order: fields.number('order'), summary: fields.text('summary'), body };
  });

  const known = services.map((s) => s.slug);
  const projects = collect(
    /^clients\/([^/]+)\/projects\/([^/]+)\.md$/,
    ({ fields, body }, [client = '', slug = '']): Project => {
      const index = `clients/${client}/index.md`;
      if (!(index in files)) fields.problem(`client "${client}" has no ${index}`);
      const projectServices = fields.textList('services');
      for (const name of projectServices.filter((n) => !known.includes(n))) {
        fields.problem(`unknown service "${name}" (known: ${known.join(', ')})`);
      }
      return {
        slug,
        client,
        title: fields.text('title'),
        year: fields.text('year'),
        role: fields.text('role'),
        order: fields.number('order'),
        services: projectServices,
        body,
        sections: projectSections(body),
      };
    },
  );

  const clients = collect(
    /^clients\/([^/]+)\/index\.md$/,
    ({ fields, body }, [slug = '']): Client => {
      const logoFile = fields.optionalText('logo');
      const logo = logoFile && files[`clients/${slug}/${logoFile}`];
      if (logoFile && logo === undefined) {
        fields.problem(`logo file "${logoFile}" not found in clients/${slug}/`);
      }
      return {
        slug,
        name: fields.text('name'),
        sector: fields.text('sector'),
        years: fields.text('years'),
        role: fields.text('role'),
        order: fields.number('order'),
        logo: logo?.trimEnd(),
        body,
        projects: projects.filter((p) => p.client === slug).sort(byOrder),
      };
    },
  );

  const articles = collect(/^writing\/([^/]+)\.md$/, ({ fields, body }, [slug = '']): Article => {
    const date = fields.text('date');
    if (date && !isDate(date)) fields.problem(`"date" must be YYYY-MM-DD, not "${date}"`);
    return { slug, title: fields.text('title'), date, summary: fields.text('summary'), body };
  });

  // about's "next" names commands; a typo would show a command that doesn't run.
  const slugs = {
    services: services.map((s) => s.slug),
    clients: Object.fromEntries(clients.map((c) => [c.slug, c.projects.map((p) => p.slug)])),
    articles: articles.map((a) => a.slug),
  };
  for (const command of about?.next ?? []) {
    const { kind } = parseCommand(command, slugs);
    if (kind === 'unknown' || kind === 'empty') {
      problems.push(`about.md: "${command}" in next is not a command`);
    }
  }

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
