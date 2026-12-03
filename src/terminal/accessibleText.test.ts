import { describe, expect, it } from 'vitest';
import { accessibleText } from './accessibleText.ts';

const html = (markup: string) => {
  const div = document.createElement('div');
  div.innerHTML = markup;
  return div;
};

describe('accessibleText', () => {
  it('reads text, labelled images by their label, and skips hidden parts', () => {
    const element = html(
      '<p><span aria-hidden="true">&gt;</span> home</p><div role="img" aria-label="Web3nabled">██▌</div><p>Hi.</p>',
    );

    expect(accessibleText(element)).toBe('home Web3nabled Hi.');
  });

  it('is empty for nothing', () => {
    expect(accessibleText(undefined)).toBe('');
  });
});
