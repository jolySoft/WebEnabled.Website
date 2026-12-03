import { describe, expect, it } from 'vitest';
import { parseFrontMatter } from './frontMatter.ts';

describe('parseFrontMatter', () => {
  it('splits YAML front matter from a trimmed Markdown body', () => {
    const file = '---\ntitle: about\norder: 2\n---\n\nHello.\n\n## more\n\nText.\n';

    expect(parseFrontMatter(file)).toEqual({
      data: { title: 'about', order: 2 },
      body: 'Hello.\n\n## more\n\nText.',
    });
  });

  it('accepts front matter with no body and Windows line endings', () => {
    expect(parseFrontMatter('---\r\ntagline: hi\r\n---\r\n')).toEqual({
      data: { tagline: 'hi' },
      body: '',
    });
  });

  it('keeps dates as text', () => {
    expect(parseFrontMatter('---\ndate: 2026-01-01\n---\n').data).toEqual({ date: '2026-01-01' });
  });

  it('treats empty front matter as no fields', () => {
    expect(parseFrontMatter('---\n---\nBody').data).toEqual({});
  });

  it('rejects a file without front matter', () => {
    expect(() => parseFrontMatter('Just text')).toThrow('no front matter');
  });

  it('rejects invalid YAML', () => {
    expect(() => parseFrontMatter('---\ntitle: [unclosed\n---\n')).toThrow('invalid front matter');
  });

  it('rejects front matter that is not a mapping', () => {
    expect(() => parseFrontMatter('---\n- a\n- b\n---\n')).toThrow('must be a mapping');
  });
});

describe('parseFrontMatter and byte order marks', () => {
  it('ignores a UTF-8 byte order mark before the front matter', () => {
    expect(parseFrontMatter('﻿---\ntitle: about\n---\n').data).toEqual({ title: 'about' });
  });
});
