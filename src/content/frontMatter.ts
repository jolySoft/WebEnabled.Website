export interface Parsed {
  data: Record<string, unknown>;
  body: string;
}

export function parseFrontMatter(_file: string): Parsed {
  return { data: {}, body: '' };
}
