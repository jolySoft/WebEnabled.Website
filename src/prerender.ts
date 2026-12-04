/** One prerendered route (ADR 0006). */
export interface Page {
  path: string;
  title: string;
  html: string;
}

/** The file a route is written to, as Cloudflare Pages serves it without `.html`. */
export function outputFile(path: string): string {
  return path === '/' ? 'index.html' : `${path.slice(1)}.html`;
}

const escape = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const root = '<div id="root"></div>';
const title = /<title>[^<]*<\/title>/;

/** The built index.html with a route's markup in the root, marked with its path, and its title. */
export function prerenderPage(template: string, page: Page): string {
  if (!template.includes(root) || !title.test(template)) {
    throw new Error('index.html has no <div id="root"></div> or <title>');
  }
  // Replacer functions, so `$&` or `$$` in content is written as it is.
  return template
    .replace(title, () => `<title>${escape(page.title)}</title>`)
    .replace(root, () => `<div id="root" data-path="${escape(page.path)}">${page.html}</div>`);
}
