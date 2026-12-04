/** One prerendered route (ADR 0006). */
export interface Page {
  path: string;
  title: string;
  html: string;
}

/** A link to a route, for visitors without JavaScript. */
export interface Link {
  path: string;
  label: string;
}

/** The file a route is written to, as Cloudflare Pages serves it without `.html`. */
export function outputFile(path: string): string {
  return path === '/' ? 'index.html' : `${path.slice(1)}.html`;
}

const escape = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const root = '<div id="root"></div>';
const title = /<title>[^<]*<\/title>/;

/**
 * The built index.html with a route's markup in the root, marked with its path,
 * and its title. `links` become ordinary links to every page, shown only without
 * JavaScript: the site's commands are buttons that need it.
 */
export function prerenderPage(template: string, page: Page, links: Link[] = []): string {
  if (!template.includes(root) || !title.test(template) || !template.includes('</body>')) {
    throw new Error('index.html has no <div id="root"></div> or <title>');
  }
  const items = links
    .map((link) => `<li><a href="${escape(link.path)}">${escape(link.label)}</a></li>`)
    .join('');
  const allPages = items
    ? `<noscript><nav class="all-pages" aria-label="All pages"><ul>${items}</ul></nav></noscript>`
    : '';
  // Replacer functions, so `$&` or `$$` in content is written as it is.
  return template
    .replace(title, () => `<title>${escape(page.title)}</title>`)
    .replace(root, () => `<div id="root" data-path="${escape(page.path)}">${page.html}</div>`)
    .replace('</body>', () => `${allPages}</body>`);
}
