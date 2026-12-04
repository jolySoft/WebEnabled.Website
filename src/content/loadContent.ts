import { marked, type Token, type TokensList } from 'marked';
import { helpCommands } from '../commands/help.ts';
import { parseCommand } from '../commands/parseCommand.ts';
import { parseFrontMatter, type Parsed } from './frontMatter.ts';
import type {
  Article,
  Client,
  Contact,
  Content,
  Help,
  Home,
  ListCopy,
  Lists,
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

  /** A mapping, read with its own Fields. */
  mapping(key: string): Fields {
    const value = this.data[key];
    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      return new Fields(`${this.path} ${key}`, value as Record<string, unknown>, this.problems);
    }
    this.missing(key, 'a mapping');
    return new Fields(`${this.path} ${key}`, {}, []);
  }

  /** A mapping of names to text, such as help.md's command descriptions; bad entries are named. */
  textMap(key: string): Record<string, string> {
    const value = this.data[key];
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      this.missing(key, 'a list of `command: description` lines');
      return {};
    }
    return Object.fromEntries(
      Object.entries(value).map(([name, text]) => {
        if (typeof text === 'string' && text.trim() !== '') return [name, text];
        this.problem(`the description of "${name}" must be text`);
        return [name, ''];
      }),
    );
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

/** Moves every heading down `shift` levels, to at most h6. */
const shiftHeadings = (html: string, shift: number) =>
  html.replace(
    /<(\/?)h([1-6])\b/g,
    (_, slash: string, level: string) => `<${slash}h${Math.min(6, Number(level) + shift)}`,
  );

/**
 * Markdown to HTML at build time (ADR 0005). Headings move down a level: the
 * page has one h1 and each screen's title is an h2, so a body's # is an h2.
 * The content is the owner's, so it is trusted.
 */
const toHtml = (markdown: string) => shiftHeadings(marked.parse(markdown, { async: false }), 1);

/**
 * The trust boundary (ADR 0005). Content is inserted as HTML, so a body may not
 * carry raw HTML, and links (in bodies and contact.md) go only to the web over
 * https, to email or phone, or to a path on this site. Links are judged as a
 * browser reads them: backslashes, control characters and character references
 * are refused (a browser turns `/\evil` or `/&#47;evil` into `//evil`), and a
 * path must resolve to this site.
 */
const site = 'https://site.invalid';
function isSafeLink(href: string): boolean {
  // eslint-disable-next-line no-control-regex
  if (/[\\\u0000-\u001f\u007f]|&(#|[a-z]+;)/i.test(href)) return false;
  if (/^(mailto|tel):/i.test(href)) return true;
  try {
    const url = new URL(href, `${site}/`);
    if (/^https:\/\//i.test(href)) return url.protocol === 'https:';
    // One leading slash: `//host/…` is protocol-relative, another site.
    return /^(\/(?!\/)|#)/.test(href) && url.origin === site;
  } catch {
    return false;
  }
}

const linkRule = 'must start https:, mailto: or tel:, or be a path on this site';

function checkLink(href: string, problem: (message: string) => void, written = href) {
  if (isSafeLink(href)) return;
  // A bare www. address becomes an http: link: quote what was written, and the fix.
  const fix = written === href ? '' : ` (write https://${written})`;
  problem(`link "${written}" ${linkRule}${fix}`);
}

function checkBody(body: string, problem: (message: string) => void) {
  let html: string | undefined;
  marked.walkTokens(marked.lexer(body), (token) => {
    if (token.type === 'html') html ??= token.raw.trim().slice(0, 40);
    else if (token.type === 'link' || token.type === 'image') {
      // A GFM autolink (`www.example.com`) is written without brackets.
      const autolink = token.type === 'link' && !/^[[!<]/.test(token.raw);
      checkLink(token.href, problem, autolink ? token.raw : token.href);
    }
  });
  // Once per file, naming the first tag: `<b>` and `</b>` are one mistake.
  if (html !== undefined) {
    problem(
      `raw HTML is not allowed in content: "${html}" (put a placeholder like <name> in backticks)`,
    );
  }
}

/** Files whose body is never shown: only their front matter is used. */
const unshownBodies = new Set(['home.md', 'lists.md', 'contact.md']);

const sectionKeys: Record<string, keyof ProjectSections> = {
  'the problem': 'problem',
  'what i did': 'whatIDid',
  'the outcome': 'outcome',
};
const sectionNames = Object.keys(sectionKeys).join(', ');

/**
 * Splits a project body into its three sections (content/README.md), each as
 * HTML with its headings below the section's h3. It uses marked's own lexer, so
 * code blocks, indentation and link definitions follow Markdown, and links may
 * refer to a definition anywhere in the body. Text that would not be shown,
 * before the first section or under another heading, is reported.
 */
function projectSections(body: string, problem: (message: string) => void): ProjectSections {
  const tokens = marked.lexer(body);
  const groups: { heading?: string; tokens: Token[] }[] = [{ tokens: [] }];
  for (const token of tokens) {
    if (token.type === 'heading' && token.depth === 2)
      groups.push({ heading: token.text, tokens: [] });
    else groups.at(-1)?.tokens.push(token);
  }

  const sections: ProjectSections = {};
  for (const { heading, tokens: group } of groups) {
    const shown = group.some((token) => token.type !== 'space' && token.type !== 'def');
    const key = heading === undefined ? undefined : sectionKeys[heading.toLowerCase()];
    if (!key) {
      if (shown && heading === undefined) problem('text before the first section is not shown');
      else if (shown) problem(`"${heading}" is not a section (${sectionNames})`);
    } else if (sections[key] !== undefined) {
      problem(`"${heading}" appears twice`);
    } else {
      const list = Object.assign(group, { links: tokens.links }) as TokensList;
      sections[key] = shiftHeadings(marked.parser(list), 3);
    }
  }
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
    const fields = new Fields(path, data, problems);
    if (!unshownBodies.has(path)) checkBody(body, (message) => fields.problem(message));
    return { fields, body, html: toHtml(body) };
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
        // Only cv has a download row (reference/html/contact-cv-error.html).
        download: path === 'cv.md' ? entry.fields.optionalText('download') : undefined,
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

  // help.md describes exactly the commands the help table lists, so neither drifts.
  const helpEntry = read('help.md');
  let help: Help | undefined;
  if (helpEntry) {
    const { fields } = helpEntry;
    const shows = fields.textMap('commands');
    for (const command of helpCommands) {
      if (!(command in shows)) fields.problem(`no description for "${command}"`);
    }
    for (const command of Object.keys(shows)) {
      if (!helpCommands.includes(command)) fields.problem(`"${command}" is not a command`);
    }
    help = { shows, keys: fields.text('keys'), html: helpEntry.html };
  }

  // lists.md: the lines around the services, clients and writing lists.
  const listCopy = (list: Fields): ListCopy => ({
    intro: list.text('intro'),
    footnote: list.text('footnote'),
    empty: list.text('empty'),
  });
  const listsFields = read('lists.md')?.fields;
  const clientsCopy = listsFields?.mapping('clients');
  const lists: Lists | undefined = listsFields &&
    clientsCopy && {
      services: listCopy(listsFields.mapping('services')),
      clients: { ...listCopy(clientsCopy), projects: clientsCopy.text('projects') },
      writing: listCopy(listsFields.mapping('writing')),
    };

  const contactEntry = read('contact.md');
  const contact: Contact | undefined = contactEntry && {
    links: contactEntry.fields.list('links').map((link) => {
      const href = link.text('href');
      if (href) checkLink(href, (message) => link.problem(message));
      return { label: link.text('label'), text: link.text('text'), href };
    }),
  };

  const services = collect(/^services\/([^/]+)\.md$/, ({ fields, html }, [slug = '']): Service => {
    const name = fields.text('name');
    if (name && name !== slug) {
      fields.problem(`"name" is "${name}" but must match the file name, "${slug}"`);
    }
    return { slug, name, order: fields.number('order'), summary: fields.text('summary'), html };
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
        sections: projectSections(body, (message) => fields.problem(message)),
      };
    },
  );

  const clients = collect(
    /^clients\/([^/]+)\/index\.md$/,
    ({ fields, html }, [slug = '']): Client => {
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
        html,
        projects: projects.filter((p) => p.client === slug).sort(byOrder),
      };
    },
  );

  const articles = collect(/^writing\/([^/]+)\.md$/, ({ fields, html }, [slug = '']): Article => {
    const date = fields.text('date');
    if (date && !isDate(date)) fields.problem(`"date" must be YYYY-MM-DD, not "${date}"`);
    return { slug, title: fields.text('title'), date, summary: fields.text('summary'), html };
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
    help,
    lists,
    cvPdf: 'cv.pdf' in files,
    home,
    about,
    cv,
    contact,
    services: services.sort(byOrder),
    clients: clients.sort(byOrder),
    articles: articles.sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug)),
  };
}
