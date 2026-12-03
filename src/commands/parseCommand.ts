import type { Command, Known } from './types.ts';

export function parseCommand(_input: string, _known: Known): Command {
  return { kind: 'empty' };
}
