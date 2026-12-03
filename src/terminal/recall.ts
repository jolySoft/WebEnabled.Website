export interface Recall {
  entries: string[];
  index: number;
  draft: string;
}
export const emptyRecall: Recall = { entries: [], index: 0, draft: '' };
export function remember(recall: Recall, _input: string): Recall {
  return recall;
}
export function older(recall: Recall, current: string): { recall: Recall; text: string } {
  return { recall, text: current };
}
export function newer(recall: Recall, current: string): { recall: Recall; text: string } {
  return { recall, text: current };
}
