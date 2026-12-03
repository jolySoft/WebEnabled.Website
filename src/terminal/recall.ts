/**
 * The prompt's command history for this visit (SPEC §5). `index` is the entry
 * shown; `entries.length` means the visitor's own draft.
 */
export interface Recall {
  entries: string[];
  index: number;
  draft: string;
}

export const emptyRecall: Recall = { entries: [], index: 0, draft: '' };

/** Remembers a command that ran, unless blank or a repeat of the last one. */
export function remember(recall: Recall, input: string): Recall {
  const command = input.trim();
  const entries =
    command === '' || command === recall.entries.at(-1)
      ? recall.entries
      : [...recall.entries, command];
  return { entries, index: entries.length, draft: '' };
}

/** ↑: the previous command, keeping what was being typed as the draft. */
export function older(recall: Recall, current: string): { recall: Recall; text: string } {
  if (recall.entries.length === 0) return { recall, text: current };
  const draft = recall.index === recall.entries.length ? current : recall.draft;
  const index = Math.max(0, recall.index - 1);
  return { recall: { ...recall, index, draft }, text: recall.entries[index] ?? current };
}

/** ↓: the next command, and past the newest, the draft. */
export function newer(recall: Recall, current: string): { recall: Recall; text: string } {
  if (recall.index >= recall.entries.length) return { recall, text: current };
  const index = recall.index + 1;
  const text = index === recall.entries.length ? recall.draft : (recall.entries[index] ?? current);
  return { recall: { ...recall, index }, text };
}
