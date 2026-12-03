/** A screen the site can show; each has exactly one command and one URL (SPEC §4). */
export type Route =
  | { screen: 'home' | 'about' | 'services' | 'clients' | 'writing' | 'contact' | 'cv' }
  | { screen: 'service'; name: string }
  | { screen: 'client'; client: string }
  | { screen: 'project'; client: string; project: string }
  | { screen: 'article'; slug: string };

/** What a line of input asks for. */
export type Command =
  | { kind: 'empty' }
  | { kind: 'show'; route: Route }
  | { kind: 'download'; path: '/cv.pdf' }
  | { kind: 'help' | 'back' | 'close' | 'clear' }
  | { kind: 'tab'; n: number }
  | { kind: 'unknown'; input: string; suggestion: string | undefined };

/** The slugs a command may name, taken from the content. */
export interface Known {
  services: string[];
  /** Client slug to that client's project slugs. */
  clients: Record<string, string[]>;
  articles: string[];
}
