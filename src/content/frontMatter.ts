import { parse } from 'yaml';

export interface Parsed {
  data: Record<string, unknown>;
  body: string;
}

const pattern = /^---\r?\n([\s\S]*?)^---[ \t]*(?:\r?\n|$)/m;

/** Splits a content file into its YAML front matter and trimmed Markdown body. */
export function parseFrontMatter(file: string): Parsed {
  // Some Windows editors save UTF-8 with a byte order mark.
  file = file.replace(/^\uFEFF/, '');
  const match = pattern.exec(file);
  if (!match || match.index !== 0)
    throw new Error('no front matter (the file must start with ---)');

  let data: unknown;
  try {
    // YAML 1.2 core schema: dates such as 2026-01-01 stay strings.
    data = parse(match[1] ?? '');
  } catch (error) {
    throw new Error(`invalid front matter: ${(error as Error).message.split('\n')[0]}`, {
      cause: error,
    });
  }
  data ??= {};
  if (typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('front matter must be a mapping of field names to values');
  }

  return { data: data as Record<string, unknown>, body: file.slice(match[0].length).trim() };
}
