/** Typed content models, built from design_assets/content/ (see its README.md). */

export interface HomeCommand {
  command: string;
  description: string;
}

export interface Home {
  tagline: string;
  /** The command list on the home screen, in order. */
  commands: HomeCommand[];
}

/** A screen that is a title and Markdown text: about, cv. */
export interface Page {
  title: string;
  /** The body rendered to HTML at build time (ADR 0005). */
  html: string;
  /** Commands suggested after the page, such as about's "next" row. */
  next: string[];
  /** cv.md's line beside `cv --download`, shown when there is a cv.pdf. */
  download?: string | undefined;
}

export interface ContactLink {
  label: string;
  text: string;
  href: string;
}

export interface Contact {
  links: ContactLink[];
}

export interface Service {
  slug: string;
  name: string;
  order: number;
  summary: string;
  /** The body as HTML, rendered at build time (ADR 0005). */
  html: string;
}

/** A case study's sections, each rendered to HTML. */
export interface ProjectSections {
  problem?: string;
  whatIDid?: string;
  outcome?: string;
}

export interface Project {
  slug: string;
  /** The slug of the client the project belongs to. */
  client: string;
  title: string;
  year: string;
  role: string;
  order: number;
  /** Service slugs; each names a loaded service. */
  services: string[];
  sections: ProjectSections;
}

export interface Client {
  slug: string;
  name: string;
  sector: string;
  years: string;
  role: string;
  order: number;
  /** ASCII logo text, when the client has one. */
  logo: string | undefined;
  /** The body as HTML, rendered at build time (ADR 0005). */
  html: string;
  projects: Project[];
}

export interface Article {
  slug: string;
  title: string;
  /** YYYY-MM-DD */
  date: string;
  summary: string;
  /** The body as HTML, rendered at build time (ADR 0005). */
  html: string;
}

/** help.md: what each command shows, the keys line, and a footnote. */
export interface Help {
  /** Keyed by the command as the help table writes it, such as `services <name>`. */
  shows: Record<string, string>;
  keys: string;
  html: string;
}

/** lists.md: the lines around one list; `{count}` stands for the number of items. */
export interface ListCopy {
  intro: string;
  footnote: string;
  /** Shown instead of the list when it has nothing in it. */
  empty: string;
}

export interface Lists {
  services: ListCopy;
  /** `projects` words a client's project count, such as `{count project|projects}`. */
  clients: ListCopy & { projects: string };
  writing: ListCopy;
}

/** Missing single-file screens are undefined, so screens can show an empty state. */
export interface Content {
  home: Home | undefined;
  about: Page | undefined;
  cv: Page | undefined;
  contact: Contact | undefined;
  help: Help | undefined;
  lists: Lists | undefined;
  /** Whether cv.pdf is in the content folder, for `cv --download`. */
  cvPdf: boolean;
  services: Service[];
  clients: Client[];
  articles: Article[];
}
