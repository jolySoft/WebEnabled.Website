/**
 * Roughly what a screen reader would say for `element`: its text, with labelled
 * images (such as the banner) read by their label and aria-hidden parts skipped.
 * Blocks are separated by spaces.
 */
export function accessibleText(element: Element | null | undefined): string {
  if (!element) return '';
  const parts: string[] = [];
  (function walk(node: Node) {
    if (node.nodeType === Node.TEXT_NODE) {
      parts.push(node.textContent ?? '');
      return;
    }
    if (!(node instanceof Element) || node.getAttribute('aria-hidden') === 'true') return;
    const label = node.getAttribute('aria-label');
    if (node.getAttribute('role') === 'img' && label) {
      parts.push(` ${label} `);
      return;
    }
    const block = !['SPAN', 'A', 'STRONG', 'EM', 'BUTTON'].includes(node.tagName);
    if (block) parts.push(' ');
    node.childNodes.forEach(walk);
    if (block) parts.push(' ');
  })(element);
  return parts.join('').replace(/\s+/g, ' ').trim();
}
