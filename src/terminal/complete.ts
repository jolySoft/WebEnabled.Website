import type { Known } from '../commands/types.ts';
export interface Completion {
  text: string;
  candidates: string[];
}
export function complete(input: string, _known: Known): Completion {
  return { text: input, candidates: [] };
}
