import { describe, expect, it } from 'vitest';
import html from '../index.html?raw';

const doc = new DOMParser().parseFromString(html, 'text/html');

describe('index.html', () => {
  it('titles the document Web3nabled', () => {
    expect(doc.title).toBe('Web3nabled');
  });

  it('declares the page language as English', () => {
    expect(doc.documentElement.lang).toBe('en');
  });
});
