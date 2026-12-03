import type { Known } from '../commands/types.ts';

/** What one command printed. */
export type Output =
  | { kind: 'home' }
  | { kind: 'unknown'; input: string; suggestion: string | undefined }
  | { kind: 'unavailable'; command: string };

/** One command in the scrollback: its echo and its output. */
export interface Entry {
  id: number;
  input: string;
  output: Output;
}

export interface Session {
  entries: Entry[];
  nextId: number;
}

export function startSession(): Session {
  return { entries: [], nextId: 0 };
}

export function run(session: Session, _input: string, _known: Known): Session {
  return session;
}
