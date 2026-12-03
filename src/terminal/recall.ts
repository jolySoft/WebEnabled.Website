/**
 * The prompt's command history for this visit (SPEC §5). `index` is the entry
 * shown, and `entries.length` is the visitor's own draft. Edits to any entry are
 * kept while walking the history, as readline does, until a command runs.
 */
export interface Recall {
  entries: string[];
  index: number;
  edits: Record<number, string>;
}

export interface RecallStep {
  recall: Recall;
  text: string;
}

export const emptyRecall: Recall = { entries: [], index: 0, edits: {} };

/** Remembers a command that ran, unless blank or a repeat of the last one. */
export function remember(recall: Recall, input: string): Recall {
  const command = input.trim();
  const entries =
    command === '' || command === recall.entries.at(-1)
      ? recall.entries
      : [...recall.entries, command];
  return { entries, index: entries.length, edits: {} };
}

/** Shows entry `to`, keeping `current` as the edit of the entry being left. */
function move(recall: Recall, current: string, to: number): RecallStep {
  const edits = { ...recall.edits, [recall.index]: current };
  return { recall: { ...recall, index: to, edits }, text: edits[to] ?? recall.entries[to] ?? '' };
}

/** ↑: the previous command. */
export function older(recall: Recall, current: string): RecallStep {
  if (recall.entries.length === 0) return { recall, text: current };
  return move(recall, current, Math.max(0, recall.index - 1));
}

/** ↓: the next command, and past the newest, the draft. */
export function newer(recall: Recall, current: string): RecallStep {
  if (recall.index >= recall.entries.length) return { recall, text: current };
  return move(recall, current, recall.index + 1);
}
