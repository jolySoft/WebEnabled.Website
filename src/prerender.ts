export interface Page {
  path: string;
  title: string;
  html: string;
}
export function outputFile(_path: string): string {
  return '';
}
export function prerenderPage(template: string, _page: Page): string {
  return template;
}
