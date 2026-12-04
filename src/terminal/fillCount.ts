/**
 * Fills in `{count}` as the number, and `{count client|clients}` as the number
 * with the singular or plural word (content/README.md).
 */
export const fillCount = (text: string, count: number) =>
  text.replace(/\{count(?: ([^|}]+)\|([^}]+))?\}/g, (_, one?: string, many?: string) =>
    one === undefined ? String(count) : `${count} ${count === 1 ? one : many}`,
  );
