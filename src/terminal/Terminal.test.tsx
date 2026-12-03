import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Client } from '../content/types.ts';
import { contentWith } from '../test/content.ts';
import { Terminal } from './Terminal.tsx';

const acme: Client = {
  slug: 'acme',
  name: 'Acme',
  sector: 'Media',
  years: '2024',
  role: 'Lead',
  order: 1,
  logo: undefined,
  html: '',
  projects: [],
};
const globex: Client = { ...acme, slug: 'globex', name: 'Globex' };

const article = { slug: 'acme', title: 'On Acme', date: '2026-01-01', summary: '', html: '' };

const content = contentWith({
  about: {
    title: 'about',
    html: '<p>Fixture bio.</p>\n<h3>how I work</h3>\n<p>Fixture way.</p>\n',
    next: ['services', 'cv', 'cv'],
  },
  cv: { title: 'cv', html: '<p>Fixture CV summary.</p>\n', next: [] },
  contact: {
    links: [
      { label: 'email', text: 'me@example.com', href: 'mailto:me@example.com' },
      { label: 'linkedin', text: 'linkedin.com/in/me', href: 'https://www.linkedin.com/in/me' },
    ],
  },
  clients: [acme, globex],
  articles: [article],
  home: {
    tagline: 'Fixture tagline.',
    commands: [
      { command: 'about', description: 'Fixture about line' },
      { command: 'cv', description: 'Fixture cv line' },
    ],
  },
});

function setup(withContent = content) {
  const user = userEvent.setup();
  const view = render(<Terminal content={withContent} />);
  const prompt = screen.getByRole('textbox', { name: 'Command' });
  // The main scrollback is hidden while another tab is active.
  const log = screen.getByRole('log', { hidden: true });
  const echoes = () => [...log.querySelectorAll('.echo')].map((e) => e.textContent);
  const lastOutput = () => (log.lastElementChild?.textContent ?? '').trim();
  return { user, view, prompt, log, echoes, lastOutput };
}

describe('Terminal layout', () => {
  it('has a tab bar with tab 1, home, marked current', () => {
    setup();
    const nav = screen.getByRole('navigation', { name: 'Open tabs' });

    expect(within(nav).getByRole('button', { name: '1 home' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('has a polite live scrollback and a labelled prompt with a visible >', () => {
    const { log, prompt } = setup();

    expect(log).toHaveAttribute('aria-live', 'polite');
    expect(prompt).toHaveAttribute('type', 'text');
    expect(prompt.closest('form')).toHaveTextContent(/^>/);
  });
});

describe('Terminal home screen', () => {
  it('starts with home echoed and printed: banner, tagline and command list', () => {
    const { echoes, log } = setup();

    expect(echoes()).toEqual(['> home']);
    const banner = within(log).getByRole('img', { name: 'Web3nabled' });
    expect(banner.textContent).toContain('█');
    expect(within(log).getByText('Fixture tagline.')).toBeInTheDocument();
    expect(within(log).getByText('about')).toBeInTheDocument();
    expect(within(log).getByText('Fixture about line')).toBeInTheDocument();
    expect(within(log).getByText('Fixture cv line')).toBeInTheDocument();
  });
});

describe('Terminal running commands', () => {
  it('echoes the command, prints its output and empties the prompt', async () => {
    const { user, prompt, echoes, log } = setup();

    await user.type(prompt, 'home{Enter}');

    expect(echoes()).toEqual(['> home', '> home']);
    expect(within(log).getAllByRole('img', { name: 'Web3nabled' })).toHaveLength(2);
    expect(prompt).toHaveValue('');
  });

  it('ignores blank input', async () => {
    const { user, prompt, echoes } = setup();

    await user.type(prompt, '   {Enter}');

    expect(echoes()).toEqual(['> home']);
  });

  it('prints the unknown-command message with a suggestion', async () => {
    const { user, prompt, lastOutput } = setup();

    await user.type(prompt, 'abuot{Enter}');

    expect(lastOutput()).toBe(
      '> abuot! Unknown command: abuot. Did you mean about? Type help for the full list.',
    );
  });

  it('leaves out the suggestion when nothing is close', async () => {
    const { user, prompt, lastOutput } = setup();

    await user.type(prompt, 'xyzzy{Enter}');

    expect(lastOutput()).toBe('> xyzzy! Unknown command: xyzzy. Type help for the full list.');
  });

  it('says when a command is not available yet', async () => {
    const { user, prompt, lastOutput } = setup();

    await user.type(prompt, 'Help{Enter}');

    expect(lastOutput()).toBe('> Helphelp: not available yet.');
  });

  it('clears the scrollback', async () => {
    const { user, prompt, echoes } = setup();

    await user.type(prompt, 'clear{Enter}');

    expect(echoes()).toEqual([]);
  });
});

describe('Terminal scrolling and landmarks', () => {
  it('does not scroll on first load, then brings each new entry into view from its start', async () => {
    const scrolls: [Element, unknown][] = [];
    const original = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = function (this: Element, options?: unknown) {
      scrolls.push([this, options]);
    };
    try {
      const { user, prompt, log } = setup();
      expect(scrolls).toEqual([]);

      await user.type(prompt, 'home{Enter}');

      expect(scrolls).toEqual([[log.lastElementChild, { block: 'start' }]]);
    } finally {
      Element.prototype.scrollIntoView = original;
    }
  });

  it('keeps the heading and the prompt inside the main landmark', () => {
    setup();
    const main = screen.getByRole('main');

    expect(within(main).getByRole('heading', { level: 1, name: 'Web3nabled' })).toBeInTheDocument();
    expect(within(main).getByRole('textbox', { name: 'Command' })).toBeInTheDocument();
  });
});

describe('Terminal and the URL', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
  });

  it('starts from the URL as if its command had been typed, with its title', () => {
    window.history.replaceState(null, '', '/services');
    const { echoes, lastOutput } = setup();

    expect(echoes()).toEqual(['> services']);
    expect(lastOutput()).toBe('> servicesservices: not available yet.');
    expect(document.title).toBe('services · Web3nabled');
  });

  it('pushes the URL of a command that has one, once, and retitles the page', async () => {
    const { user, prompt } = setup();
    const start = window.history.length;

    await user.type(prompt, 'about{Enter}');
    expect(window.location.pathname).toBe('/about');
    expect(window.history.length).toBe(start + 1);
    expect(document.title).toBe('about · Web3nabled');

    await user.type(prompt, 'about{Enter}');
    expect(window.history.length).toBe(start + 1);
  });

  it('leaves the URL alone for unknown commands and built-ins', async () => {
    const { user, prompt } = setup();
    const start = window.history.length;

    await user.type(prompt, 'abuot{Enter}clear{Enter}');

    expect(window.location.pathname).toBe('/');
    expect(window.history.length).toBe(start);
  });

  it('runs the command for the URL when the browser goes back, without pushing', async () => {
    const { user, prompt, echoes } = setup();
    await user.type(prompt, 'about{Enter}');
    const length = window.history.length;

    window.history.back();

    await waitFor(() => expect(echoes()).toEqual(['> home', '> about', '> home']));
    expect(window.location.pathname).toBe('/');
    expect(window.history.length).toBe(length);
    expect(document.title).toBe('Web3nabled');
  });

  it('goes back with the back command, echoing it', async () => {
    const { user, prompt, echoes } = setup();
    await user.type(prompt, 'about{Enter}back{Enter}');

    await waitFor(() => expect(echoes()).toEqual(['> home', '> about', '> back', '> home']));
    expect(window.location.pathname).toBe('/');
  });

  it('stays on the site when there is nothing to go back to', async () => {
    const { user, prompt, lastOutput } = setup();

    await user.type(prompt, 'back{Enter}');

    expect(lastOutput()).toBe('> backback: nothing to go back to.');
    expect(window.location.pathname).toBe('/');
  });
});

describe('Terminal and unusual URLs', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
  });

  it('normalises a deep link to its canonical URL, so typing it again pushes nothing', async () => {
    window.history.replaceState(null, '', '/About/');
    const { user, prompt } = setup();
    expect(window.location.pathname).toBe('/about');
    const length = window.history.length;

    await user.type(prompt, 'about{Enter}');

    expect(window.history.length).toBe(length);
  });

  it('ignores a history move that only changes the hash', async () => {
    const { user, prompt, echoes } = setup();
    await user.type(prompt, 'about{Enter}');
    window.history.pushState(null, '', '/about#x');

    window.history.back();

    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(echoes()).toEqual(['> home', '> about']);
  });

  it('can go back past entries the site did not push itself', async () => {
    const { user, prompt, echoes } = setup();
    await user.type(prompt, 'about{Enter}');
    window.history.pushState(null, '', '/about#x');

    await user.type(prompt, 'back{Enter}');

    await waitFor(() => expect(echoes().at(-1)).toBe('> back'));
    expect(screen.queryByText('back: nothing to go back to.')).not.toBeInTheDocument();
  });
});

describe('Terminal tabs', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
  });

  const tabs = () =>
    within(screen.getByRole('navigation', { name: 'Open tabs' }))
      .getAllByRole('button')
      .filter((b) => !b.getAttribute('aria-label'))
      .map((b) => `${b.textContent}${b.getAttribute('aria-current') ? ' *' : ''}`);
  const tabView = () => screen.getByRole('region', { name: /^tab \d+/ }).textContent;

  it('opens a tab for a tab command, with its echo and screen, keeping the main scrollback', async () => {
    const { user, prompt, log } = setup();

    await user.type(prompt, 'clients acme{Enter}');

    expect(tabs()).toEqual(['1 home', '2 acme *']);
    expect(tabView()).toBe('> clients acmeclients acme: not available yet.');
    expect(window.location.pathname).toBe('/clients/acme');
    expect(log).not.toBeVisible();
    expect(log.querySelectorAll('.echo')).toHaveLength(1);
  });

  it('focuses the tab already open instead of opening another', async () => {
    const { user, prompt } = setup();

    await user.type(prompt, 'clients acme{Enter}clients globex{Enter}clients ACME{Enter}');

    expect(tabs()).toEqual(['1 home', '2 acme *', '3 globex']);
  });

  it('switches to tab 1 to print', async () => {
    const { user, prompt, log, echoes } = setup();

    await user.type(prompt, 'clients acme{Enter}about{Enter}');

    expect(tabs()).toEqual(['1 home *', '2 acme']);
    expect(log).toBeVisible();
    expect(echoes()).toEqual(['> home', '> about']);
    expect(window.location.pathname).toBe('/about');
  });

  it('focuses a tab by clicking it or with tab <n>, replacing the URL', async () => {
    const { user, prompt } = setup();
    await user.type(prompt, 'clients acme{Enter}');
    const length = window.history.length;

    await user.click(screen.getByRole('button', { name: '1 home' }));
    expect(tabs()).toEqual(['1 home *', '2 acme']);
    expect(window.location.pathname).toBe('/');

    await user.type(prompt, 'tab 2{Enter}');
    expect(tabs()).toEqual(['1 home', '2 acme *']);
    expect(window.location.pathname).toBe('/clients/acme');
    expect(window.history.length).toBe(length);
  });

  it('says when there is no such tab', async () => {
    const { user, prompt, lastOutput } = setup();

    await user.type(prompt, 'tab 3{Enter}');

    expect(lastOutput()).toBe('> tab 3tab 3: no such tab.');
  });

  it('closes a tab with close or its button, focusing the left neighbour', async () => {
    const { user, prompt } = setup();
    await user.type(prompt, 'clients acme{Enter}clients globex{Enter}close{Enter}');
    expect(tabs()).toEqual(['1 home', '2 acme *']);
    expect(window.location.pathname).toBe('/clients/acme');

    await user.click(screen.getByRole('button', { name: 'Close tab 2' }));
    expect(tabs()).toEqual(['1 home *']);
    expect(window.location.pathname).toBe('/');
  });

  it('does nothing for close on tab 1', async () => {
    const { user, prompt, echoes } = setup();

    await user.type(prompt, 'close{Enter}');

    expect(echoes()).toEqual(['> home']);
    expect(tabs()).toEqual(['1 home *']);
  });

  it('opens the tab on a fresh load of a tab URL, over the home screen', () => {
    window.history.replaceState(null, '', '/clients/acme');
    const { echoes } = setup();

    expect(tabs()).toEqual(['1 home', '2 acme *']);
    expect(echoes()).toEqual(['> home']);
    expect(tabView()).toBe('> clients acmeclients acme: not available yet.');
  });

  it('follows browser back to a tab URL and to tab 1', async () => {
    const { user, prompt, echoes } = setup();
    await user.type(prompt, 'clients acme{Enter}about{Enter}');

    window.history.back();
    await waitFor(() => expect(tabs()).toEqual(['1 home', '2 acme *']));

    window.history.back();
    await waitFor(() => expect(tabs()).toEqual(['1 home *', '2 acme']));
    expect(echoes()).toEqual(['> home', '> about', '> home']);
  });
});

describe('Terminal tabs, history and focus', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
  });

  it('goes back even when switching tabs left two entries with the same URL', async () => {
    const { user, prompt, echoes } = setup();
    await user.type(prompt, 'clients acme{Enter}abuot{Enter}');
    expect(window.location.pathname).toBe('/');

    window.history.back();

    await waitFor(() => expect(echoes().at(-1)).toBe('> home'));
    expect(echoes()).toEqual(['> home', '> abuot', '> home']);
  });

  it('gives tabs with the same label their own identity', async () => {
    const errors: unknown[] = [];
    const original = console.error;
    console.error = (...args: unknown[]) => errors.push(args);
    try {
      const { user, prompt } = setup();
      await user.type(prompt, 'clients acme{Enter}writing acme{Enter}');
      await user.click(screen.getByRole('button', { name: 'Close tab 2' }));

      expect(screen.getByRole('button', { name: '2 acme' })).toHaveAttribute(
        'aria-current',
        'page',
      );
      expect(errors.filter((e) => String(e).includes('same key'))).toEqual([]);
    } finally {
      console.error = original;
    }
  });

  it("announces a tab's screen by inserting it into a live region that was already there", async () => {
    const { user, prompt, view } = setup();
    const live = view.container.querySelector('.tab-view');
    expect(live).toHaveAttribute('aria-live', 'polite');

    await user.type(prompt, 'clients acme{Enter}');

    expect(view.container.querySelector('.tab-view')).toBe(live);
    expect(live).toContainElement(screen.getByRole('region', { name: 'tab 2, acme' }));
  });

  it('announces output printed from another tab, where the log was hidden until now', async () => {
    const { user, prompt } = setup();
    const status = screen.getByRole('status');
    expect(status).toHaveTextContent('');

    await user.type(prompt, 'clients acme{Enter}help{Enter}');

    expect(status).toHaveTextContent('help help: not available yet.');
  });

  it('announces a labelled image by its name, not its characters', async () => {
    const { user, prompt } = setup();

    await user.type(prompt, 'clients acme{Enter}home{Enter}');

    const said = screen.getByRole('status').textContent ?? '';
    expect(said).toContain('Web3nabled');
    expect(said).not.toContain('█');
  });

  it('shows the latest output again when tab 1 is focused', async () => {
    const scrolls: Element[] = [];
    const original = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = function (this: Element) {
      scrolls.push(this);
    };
    try {
      const { user, prompt, log } = setup();
      await user.type(prompt, 'clients acme{Enter}');
      scrolls.length = 0;

      await user.click(screen.getByRole('button', { name: '1 home' }));

      expect(scrolls).toEqual([log.lastElementChild]);
    } finally {
      Element.prototype.scrollIntoView = original;
    }
  });

  it('puts focus in the prompt after closing a tab with its button', async () => {
    const { user, prompt } = setup();
    await user.type(prompt, 'clients acme{Enter}');

    await user.click(screen.getByRole('button', { name: 'Close tab 2' }));

    expect(prompt).toHaveFocus();
  });

  it('does not echo back into the hidden main terminal', async () => {
    const { user, prompt, echoes } = setup();
    await user.type(prompt, 'clients acme{Enter}back{Enter}');

    await waitFor(() => expect(echoes()).toEqual(['> home', '> home']));
  });
});

describe('Terminal prose screens', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
  });

  it('prints about: its title, formatted body and next commands', async () => {
    const { user, prompt, log } = setup();

    await user.type(prompt, 'about{Enter}');

    const entry = log.lastElementChild as HTMLElement;
    // One h1 for the page; screen titles are h2, and their sections h3.
    expect(within(entry).getByRole('heading', { level: 2, name: 'about' })).toBeInTheDocument();
    expect(within(entry).getByText('Fixture bio.')).toBeInTheDocument();
    expect(
      within(entry).getByRole('heading', { level: 3, name: 'how I work' }),
    ).toBeInTheDocument();
    expect(within(entry).getByText('next').parentElement).toHaveTextContent('next services cv cv');
  });

  it('prints contact as labelled links', async () => {
    const { user, prompt, log } = setup();

    await user.type(prompt, 'contact{Enter}');

    const entry = log.lastElementChild as HTMLElement;
    expect(within(entry).getByRole('link', { name: 'me@example.com' })).toHaveAttribute(
      'href',
      'mailto:me@example.com',
    );
    expect(within(entry).getByText('linkedin')).toBeInTheDocument();
    expect(within(entry).getByRole('link', { name: 'linkedin.com/in/me' })).toHaveAttribute(
      'href',
      'https://www.linkedin.com/in/me',
    );
  });

  it('prints the cv summary', async () => {
    const { user, prompt, lastOutput } = setup();

    await user.type(prompt, 'cv{Enter}');

    expect(lastOutput()).toBe('> cvFixture CV summary.');
  });

  it('says contact has nothing yet when it lists no links', async () => {
    const { user, prompt, lastOutput } = setup(contentWith({ contact: { links: [] } }));

    await user.type(prompt, 'contact{Enter}');

    expect(lastOutput()).toBe('> contactcontact: nothing here yet.');
  });

  it.each(['about', 'contact', 'cv'])('says when %s has no content yet', async (command) => {
    const { user, prompt, lastOutput } = setup(contentWith());

    await user.type(prompt, `${command}{Enter}`);

    expect(lastOutput()).toBe(`> ${command}${command}: nothing here yet.`);
  });
});
