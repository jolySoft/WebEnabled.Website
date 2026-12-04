export interface HelpRow {
  command: string;
  url: string;
  where: 'inline' | 'tab' | 'file';
}
export const helpRows: HelpRow[] = [];
export const builtins: string[] = [];
