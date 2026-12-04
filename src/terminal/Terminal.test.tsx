import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { helpCommands } from '../commands/help.ts';
import type { Client, Project } from '../content/types.ts';
import { contentWith } from '../test/content.ts';
import { Terminal } from './Terminal.tsx';
import bannerText from '../../design_assets/logo/banner.txt?raw';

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

const desktopBar = () => document.querySelector('nav.tabbar') as HTMLElement;
const tabs = () =>
  [...desktopBar().querySelectorAll('.tab')].map(
    (tab) => `${tab.textContent}${tab.getAttribute('aria-current') ? ' *' : ''}`,
  );

const phoneBar = () => document.querySelector('nav.topbar') as HTMLElement;

/** Records each element scrolled into view, and the options (jsdom has no scrollIntoView). */
function scrollSpy() {
  const scrolled = Object.assign([] as Element[], { options: [] as unknown[] });
  const original = Element.prototype.scrollIntoView;
  Element.prototype.scrollIntoView = function (this: Element, options?: unknown) {
    scrolled.push(this);
    scrolled.options.push(options);
  };
  onTestFinished(() => {
    Element.prototype.scrollIntoView = original;
  });
  return scrolled;
}

function setup(withContent = content) {
  const user = userEvent.setup();
  const view = render(<Terminal content={withContent} path={window.location.pathname} />);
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
    // Both bars are in the DOM; CSS shows one per breakpoint. This is the desktop one.
    const nav = desktopBar();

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
    // The banner file exactly, every leading space kept (logo/README.md).
    expect(banner.textContent).toBe(bannerText.trimEnd());
    expect(banner.textContent?.split('\n').map((row) => row.length)).toEqual([60, 61, 62, 68, 69]);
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

  it('says when a list has nothing in it', async () => {
    const { user, prompt, lastOutput } = setup();

    await user.type(prompt, 'Services{Enter}');

    expect(lastOutput()).toBe('> Servicesservices: nothing here yet.');
  });

  it('clears the scrollback', async () => {
    const { user, prompt, echoes } = setup();

    await user.type(prompt, 'clear{Enter}');

    expect(echoes()).toEqual([]);
  });
});

describe('Terminal scrolling and landmarks', () => {
  it('does not scroll on first load, then brings each new entry into view from its start', async () => {
    const scrolls = scrollSpy();
    const { user, prompt, log } = setup();
    expect([...scrolls]).toEqual([]);

    await user.type(prompt, 'home{Enter}');

    expect([...scrolls]).toEqual([log.lastElementChild]);
    expect(scrolls.options).toEqual([{ block: 'start' }]);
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
    expect(lastOutput()).toBe('> servicesservices: nothing here yet.');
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

  it('brings the earlier screen back into view when the browser goes back, without printing it again', async () => {
    const scrolled = scrollSpy();
    const { user, prompt, echoes, log } = setup();
    await user.type(prompt, 'about{Enter}');
    const length = window.history.length;
    scrolled.length = 0;

    window.history.back();

    await waitFor(() => expect(window.location.pathname).toBe('/'));
    await waitFor(() => expect(scrolled.at(-1)).toBe(log.firstElementChild));
    expect(echoes()).toEqual(['> home', '> about']);
    expect(window.history.length).toBe(length);
    expect(document.title).toBe('Web3nabled');
    expect(screen.getByRole('status')).toHaveTextContent(/^home/);
  });

  it('goes back with the back command exactly as the browser does, without echoing it', async () => {
    const scrolled = scrollSpy();
    const { user, prompt, echoes, log } = setup();
    await user.type(prompt, 'about{Enter}back{Enter}');

    await waitFor(() => expect(window.location.pathname).toBe('/'));
    await waitFor(() => expect(scrolled.at(-1)).toBe(log.firstElementChild));
    expect(echoes()).toEqual(['> home', '> about']);
  });

  it('goes back to the copy of a screen that was showing, not a later one', async () => {
    const scrolled = scrollSpy();
    const { user, prompt, log } = setup();
    await user.type(prompt, 'about{Enter}contact{Enter}about{Enter}');

    window.history.back();
    await waitFor(() => expect(window.location.pathname).toBe('/contact'));
    window.history.back();

    await waitFor(() => expect(window.location.pathname).toBe('/about'));
    await waitFor(() => expect(scrolled.at(-1)).toBe(log.children[1]));
  });

  it('returns to tab 1 at the entry on screen, not the latest one printed', async () => {
    const scrolled = scrollSpy();
    const { user, prompt, log } = setup();
    await user.type(prompt, 'about{Enter}contact{Enter}back{Enter}');
    await waitFor(() => expect(window.location.pathname).toBe('/about'));
    await user.type(prompt, 'clients acme{Enter}');

    await user.click(screen.getByRole('button', { name: '1 home' }));

    expect(window.location.pathname).toBe('/about');
    expect(scrolled.at(-1)).toBe(log.children[1]);
  });

  it('goes back to the copy printed last when a screen is printed twice in a row', async () => {
    const scrolled = scrollSpy();
    const { user, prompt, log } = setup();
    await user.type(prompt, 'about{Enter}about{Enter}contact{Enter}');

    window.history.back();

    await waitFor(() => expect(window.location.pathname).toBe('/about'));
    await waitFor(() => expect(scrolled.at(-1)).toBe(log.children[2]));
  });

  it('keeps the entry on screen through a tab switch, for going back to it later', async () => {
    const scrolled = scrollSpy();
    const { user, prompt, log } = setup();
    await user.type(prompt, 'about{Enter}clients acme{Enter}');
    await user.click(screen.getByRole('button', { name: '1 home' }));
    await user.type(prompt, 'contact{Enter}about{Enter}');

    window.history.back();
    await waitFor(() => expect(window.location.pathname).toBe('/contact'));
    window.history.back();

    await waitFor(() => expect(window.location.pathname).toBe('/about'));
    await waitFor(() => expect(scrolled.at(-1)).toBe(log.children[1]));
  });

  it('does not print an unknown URL again after its tab-switch history entry', async () => {
    window.history.replaceState(null, '', '/nope');
    const { user, prompt, echoes } = setup();
    await user.type(prompt, 'clients acme{Enter}');
    await user.click(screen.getByRole('button', { name: 'Close tab 2' }));
    await user.type(prompt, 'about{Enter}');

    window.history.back();

    await waitFor(() => expect(window.location.pathname).toBe('/nope'));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(echoes()).toEqual(['> nope', '> about']);
  });

  it('goes back to whatever was on screen at that URL, such as help', async () => {
    const scrolled = scrollSpy();
    const { user, prompt, log } = setup();
    await user.type(prompt, 'about{Enter}help{Enter}contact{Enter}');

    window.history.back();

    await waitFor(() => expect(window.location.pathname).toBe('/about'));
    await waitFor(() => expect(scrolled.at(-1)).toBe(log.children[2]));
  });

  it('ignores an entry recorded before a reload, finding the screen by its URL', async () => {
    window.history.replaceState({ depth: 0, entry: 7, visit: 'an earlier visit' }, '', '/');
    const { user, prompt, echoes } = setup();
    await user.type(prompt, 'about{Enter}');
    window.history.pushState({ depth: 1, entry: 0, visit: 'an earlier visit' }, '', '/contact');
    window.history.pushState(null, '', '/about');
    window.dispatchEvent(new PopStateEvent('popstate'));
    window.history.back();

    await waitFor(() => expect(window.location.pathname).toBe('/contact'));
    // Entry 0 is home in this visit, not contact: contact is printed, not home revisited.
    await waitFor(() => expect(echoes().at(-1)).toBe('> contact'));
  });

  it('prints a cleared screen again only once, however often history returns to it', async () => {
    const { user, prompt, echoes } = setup();
    await user.type(prompt, 'about{Enter}contact{Enter}clear{Enter}');

    window.history.back();
    await waitFor(() => expect(echoes()).toEqual(['> about']));
    window.history.forward();
    await waitFor(() => expect(echoes()).toEqual(['> about', '> contact']));
    window.history.back();

    await waitFor(() => expect(window.location.pathname).toBe('/about'));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(echoes()).toEqual(['> about', '> contact']);
  });

  it('does not print an unknown URL again when coming back to it', async () => {
    window.history.replaceState(null, '', '/nope');
    const { user, prompt, echoes } = setup();
    await user.type(prompt, 'about{Enter}');

    window.history.back();

    await waitFor(() => expect(window.location.pathname).toBe('/nope'));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(echoes()).toEqual(['> nope', '> about']);
  });

  it('prints the screen again when it was cleared from the scrollback', async () => {
    const { user, prompt, echoes } = setup();
    await user.type(prompt, 'about{Enter}clear{Enter}');

    window.history.back();

    await waitFor(() => expect(echoes()).toEqual(['> home']));
  });

  it('does not repeat a list when coming back to it from a tab', async () => {
    const { user, prompt, echoes } = setup();
    await user.type(prompt, 'contact{Enter}clients acme{Enter}');

    window.history.back();

    await waitFor(() => expect(tabs()).toEqual(['1 home *', '2 acme']));
    expect(echoes()).toEqual(['> home', '> contact']);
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

    await waitFor(() => expect(window.location.hash).toBe(''));
    expect(echoes()).toEqual(['> home', '> about']);
    expect(screen.queryByText('back: nothing to go back to.')).not.toBeInTheDocument();
  });
});

describe('Terminal tabs', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
  });

  const tabView = () => screen.getByRole('region', { name: /^tab \d+/ }).textContent;

  it('opens a tab for a tab command, with its echo and screen, keeping the main scrollback', async () => {
    const { user, prompt, log } = setup();

    await user.type(prompt, 'clients acme{Enter}');

    expect(tabs()).toEqual(['1 home', '2 acme *']);
    expect(tabView()).toMatch(/^> clients acme/);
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
    expect(tabView()).toMatch(/^> clients acme/);
  });

  it('follows browser back to a tab URL and to tab 1', async () => {
    const { user, prompt, echoes } = setup();
    await user.type(prompt, 'clients acme{Enter}about{Enter}');

    window.history.back();
    await waitFor(() => expect(tabs()).toEqual(['1 home', '2 acme *']));

    window.history.back();
    await waitFor(() => expect(tabs()).toEqual(['1 home *', '2 acme']));
    expect(echoes()).toEqual(['> home', '> about']);
  });
});

describe('Terminal tabs, history and focus', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
  });

  it('goes back even when switching tabs left two entries with the same URL', async () => {
    const { user, prompt, echoes, log } = setup();
    await user.type(prompt, 'clients acme{Enter}abuot{Enter}');
    expect(window.location.pathname).toBe('/');

    const scrolled = scrollSpy();

    window.history.back();

    await waitFor(() => expect(scrolled.at(-1)).toBe(log.firstElementChild));
    expect(echoes()).toEqual(['> home', '> abuot']);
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

    await user.type(prompt, 'clients acme{Enter}services{Enter}');

    expect(status).toHaveTextContent('services services: nothing here yet.');
  });

  it('announces a labelled image by its name, not its characters', async () => {
    const { user, prompt } = setup();

    await user.type(prompt, 'clients acme{Enter}home{Enter}');

    const said = screen.getByRole('status').textContent ?? '';
    expect(said).toContain('Web3nabled');
    // None of the art's rows is read out, only the name.
    for (const row of bannerText.trimEnd().split('\n')) expect(said).not.toContain(row.trim());
  });

  it('shows the latest output again when tab 1 is focused', async () => {
    const scrolls = scrollSpy();
    const { user, prompt, log } = setup();
    await user.type(prompt, 'clients acme{Enter}');
    scrolls.length = 0;

    await user.click(screen.getByRole('button', { name: '1 home' }));

    expect([...scrolls]).toEqual([log.lastElementChild]);
  });

  it('puts focus in the prompt after closing a tab with its button', async () => {
    const { user, prompt } = setup();
    await user.type(prompt, 'clients acme{Enter}');

    await user.click(screen.getByRole('button', { name: 'Close tab 2' }));

    expect(prompt).toHaveFocus();
  });

  it('goes back from a tab to the home screen already printed, echoing nothing', async () => {
    const { user, prompt, echoes } = setup();
    await user.type(prompt, 'clients acme{Enter}back{Enter}');

    await waitFor(() => expect(window.location.pathname).toBe('/'));
    expect(echoes()).toEqual(['> home']);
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

describe('Terminal tab screens', () => {
  const project = (
    fields: Partial<Project> & Pick<Project, 'slug' | 'client' | 'title'>,
  ): Project => ({
    year: '2024',
    role: 'Lead',
    order: 1,
    services: ['agile'],
    sections: {},
    ...fields,
  });
  const billing = project({
    slug: 'billing-rebuild',
    client: 'acme',
    title: 'Billing rebuild',
    services: ['agile', 'engineering'],
    sections: {
      problem: '<p>Slow releases.</p>\n',
      whatIDid: '<p>Pipelines.</p>\n',
      outcome: '<p>Weekly releases.</p>\n',
    },
  });
  const site = project({
    slug: 'website',
    client: 'acme',
    title: 'Website',
    order: 2,
    year: '2025',
  });
  const platform = project({ slug: 'platform', client: 'globex', title: 'Platform', year: '2023' });
  const caseStudies = contentWith({
    services: [
      { slug: 'agile', name: 'agile', order: 1, summary: '', html: '<p>Fixture agile.</p>\n' },
      { slug: 'engineering', name: 'engineering', order: 2, summary: '', html: '' },
      { slug: 'culture', name: 'culture', order: 3, summary: '', html: '' },
    ],
    clients: [
      { ...acme, logo: ' /\\\n/__\\', html: '<p>Fixture Acme.</p>\n', projects: [billing, site] },
      { ...globex, projects: [platform] },
      { ...acme, slug: 'initech', name: 'Initech' },
    ],
    articles: [
      { ...article, slug: 'on-teams', title: 'On teams', html: '<p>Fixture article.</p>\n' },
    ],
  });

  beforeEach(() => {
    window.history.replaceState(null, '', '/');
  });

  async function open(command: string) {
    const { user, prompt } = setup(caseStudies);
    await user.type(prompt, `${command}{Enter}`);
    return screen.getByRole('region', { name: /^tab 2/ });
  }
  const rows = (list: HTMLElement) =>
    within(list)
      .getAllByRole('listitem')
      .map((row) =>
        [...(row.querySelector('button')?.children ?? [])]
          .filter((cell) => !cell.classList.contains('visually-hidden'))
          .map((cell) => cell.textContent),
      );

  it('shows a service and the projects tagged with it across clients', async () => {
    const tab = await open('services agile');

    expect(within(tab).getByRole('heading', { level: 2, name: 'agile' })).toBeInTheDocument();
    expect(within(tab).getByText('Fixture agile.')).toBeInTheDocument();
    expect(rows(within(tab).getByRole('list', { name: 'projects tagged agile' }))).toEqual([
      ['1', 'Billing rebuild', 'Acme', '2024'],
      ['2', 'Website', 'Acme', '2025'],
      ['3', 'Platform', 'Globex', '2023'],
    ]);
  });

  it('says when no projects are tagged with a service', async () => {
    const tab = await open('services culture');

    expect(within(tab).getByText('No projects tagged culture yet.')).toBeInTheDocument();
  });

  it('shows a client: title, details, body, logo and projects', async () => {
    const tab = await open('clients acme');

    expect(within(tab).getByRole('heading', { level: 2, name: 'Acme' })).toBeInTheDocument();
    expect(tab.querySelector('.details')).toHaveTextContent('Media · 2024 · Lead');
    expect(within(tab).getByText('Fixture Acme.')).toBeInTheDocument();
    expect(within(tab).getByRole('img', { name: 'Acme logo' })).toHaveTextContent('/__');
    expect(rows(within(tab).getByRole('list', { name: 'projects' }))).toEqual([
      ['1', 'Billing rebuild', 'agile, engineering', '2024'],
      ['2', 'Website', 'agile', '2025'],
    ]);
  });

  it('leaves empty details out of the details line', async () => {
    const { user, prompt } = setup(
      contentWith({ clients: [{ ...acme, role: '', projects: [{ ...site, role: '' }] }] }),
    );
    await user.type(prompt, 'clients acme/website{Enter}');

    expect(document.querySelector('.details')).toHaveTextContent(/^Acme · agile · 2025$/);
  });

  it('says when a client has no projects listed', async () => {
    const tab = await open('clients initech');

    expect(within(tab).getByText('No projects listed yet.')).toBeInTheDocument();
    expect(within(tab).queryByRole('img')).not.toBeInTheDocument();
  });

  it('shows a project as a case study, with more from the client', async () => {
    const tab = await open('clients acme/billing-rebuild');

    expect(
      within(tab).getByRole('heading', { level: 2, name: 'Billing rebuild' }),
    ).toBeInTheDocument();
    expect(tab.querySelector('.details')).toHaveTextContent(
      'Acme · agile, engineering · 2024 · Lead',
    );
    expect(
      within(tab)
        .getAllByRole('heading', { level: 3 })
        .map((h) => h.textContent),
    ).toEqual(['the problem', 'what I did', 'the outcome']);
    expect(within(tab).getByText('Weekly releases.')).toBeInTheDocument();
    expect(rows(within(tab).getByRole('list', { name: 'more from Acme' }))).toEqual([
      ['1', 'Website', 'agile', '2025'],
    ]);
  });

  it('opens a project by tapping its row', async () => {
    const { user, prompt } = setup(caseStudies);
    await user.type(prompt, 'services agile{Enter}');

    await user.click(screen.getByRole('button', { name: /Billing rebuild/ }));

    expect(window.location.pathname).toBe('/clients/acme/billing-rebuild');
    expect(screen.getByRole('region', { name: 'tab 3, billing-rebuild' })).toHaveTextContent(
      '> clients acme/billing-rebuild',
    );
  });

  it('names a project row clearly for screen readers', async () => {
    const { user, prompt } = setup(caseStudies);
    await user.type(prompt, 'services agile{Enter}');

    expect(
      screen.getByRole('button', { name: /^1, ?Billing rebuild, ?Acme, ?2024$/ }),
    ).toBeInTheDocument();
  });

  it('puts focus in the prompt when a row tapped from the keyboard is replaced', async () => {
    const { user, prompt } = setup(caseStudies);
    await user.type(prompt, 'services agile{Enter}');
    screen.getByRole('button', { name: /^1, ?Billing rebuild, ?Acme, ?2024$/ }).focus();

    await user.keyboard('{Enter}');

    expect(window.location.pathname).toBe('/clients/acme/billing-rebuild');
    expect(prompt).toHaveFocus();
  });

  it('leaves focus alone after a mouse or touch tap', async () => {
    const { user, prompt } = setup(caseStudies);
    await user.type(prompt, 'services agile{Enter}');
    prompt.blur();

    await user.click(screen.getByRole('button', { name: /Billing rebuild/ }));

    expect(window.location.pathname).toBe('/clients/acme/billing-rebuild');
    expect(prompt).not.toHaveFocus();
  });

  it("taps a project's client and services", async () => {
    const { user, prompt } = setup(caseStudies);
    await user.type(prompt, 'clients acme/billing-rebuild{Enter}');
    const tab = screen.getByRole('region', { name: /^tab 2/ });

    expect(within(tab).getByRole('button', { name: 'engineering' })).toBeInTheDocument();
    await user.click(within(tab).getByRole('button', { name: 'Acme' }));

    expect(window.location.pathname).toBe('/clients/acme');
  });

  it('shows an article in the project layout', async () => {
    const tab = await open('writing on-teams');

    expect(within(tab).getByRole('heading', { level: 2, name: 'On teams' })).toBeInTheDocument();
    expect(within(tab).getByText('2026-01-01')).toBeInTheDocument();
    expect(within(tab).getByText('Fixture article.')).toBeInTheDocument();
  });
});

describe('Terminal tappable commands', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
  });

  it('runs a command from the home list as if it had been typed', async () => {
    const { user, prompt, log, echoes } = setup();

    await user.click(within(log).getByRole('button', { name: 'about' }));

    expect(echoes()).toEqual(['> home', '> about']);
    expect(window.location.pathname).toBe('/about');
    expect(prompt).toHaveValue('');
  });

  it("runs about's next commands", async () => {
    const { user, prompt, log, echoes } = setup();
    await user.type(prompt, 'about{Enter}');

    // about's fixture lists cv twice; either runs it.
    const [cv] = within(log.lastElementChild as HTMLElement).getAllByRole('button', { name: 'cv' });
    if (cv) await user.click(cv);

    expect(echoes().at(-1)).toBe('> cv');
  });

  it('runs the suggestion and help from the unknown-command message', async () => {
    const { user, prompt, log, echoes } = setup();
    await user.type(prompt, 'abuot{Enter}');
    const message = log.lastElementChild as HTMLElement;

    await user.click(within(message).getByRole('button', { name: 'about' }));
    expect(echoes().at(-1)).toBe('> about');

    await user.click(within(message).getByRole('button', { name: 'help' }));
    expect(echoes().at(-1)).toBe('> help');
  });

  describe('on a desktop with motion allowed', () => {
    beforeEach(() => {
      vi.useFakeTimers();
      vi.stubGlobal('matchMedia', (query: string) => ({
        matches: query === '(hover: hover) and (pointer: fine)',
      }));
    });
    afterEach(() => {
      vi.useRealTimers();
      vi.unstubAllGlobals();
    });

    it('types the command into the prompt, then runs it, within 300 ms', async () => {
      render(<Terminal content={content} path={window.location.pathname} />);
      const prompt = screen.getByRole('textbox', { name: 'Command' });
      const log = screen.getByRole('log');

      fireEvent.click(within(log).getByRole('button', { name: 'about' }));
      await vi.advanceTimersByTimeAsync(60);
      expect((prompt as HTMLInputElement).value.length).toBeGreaterThan(0);
      expect((prompt as HTMLInputElement).value.length).toBeLessThan('about'.length);

      await vi.advanceTimersByTimeAsync(240);
      expect(log.querySelectorAll('.echo')).toHaveLength(2);
      expect(prompt).toHaveValue('');
    });

    it('runs a touch tap at once, without typing it', async () => {
      render(<Terminal content={content} path={window.location.pathname} />);
      const log = screen.getByRole('log');
      const about = within(log).getByRole('button', { name: 'about' });

      fireEvent.pointerDown(about, { pointerType: 'touch' });
      fireEvent.click(about, { detail: 1 });

      expect(log.querySelectorAll('.echo')).toHaveLength(2);
    });

    it('runs the whole command once when Enter is pressed while it types', async () => {
      render(<Terminal content={content} path={window.location.pathname} />);
      const prompt = screen.getByRole('textbox', { name: 'Command' });
      const log = screen.getByRole('log');

      fireEvent.click(within(log).getByRole('button', { name: 'about' }));
      await vi.advanceTimersByTimeAsync(60);
      fireEvent.submit(prompt.closest('form') as HTMLFormElement);
      await vi.advanceTimersByTimeAsync(400);

      expect([...log.querySelectorAll('.echo')].map((e) => e.textContent)).toEqual([
        '> home',
        '> about',
      ]);
    });

    it('stops typing when the visitor types, keeping what they typed', async () => {
      render(<Terminal content={content} path={window.location.pathname} />);
      const prompt = screen.getByRole('textbox', { name: 'Command' });
      const log = screen.getByRole('log');

      fireEvent.click(within(log).getByRole('button', { name: 'about' }));
      await vi.advanceTimersByTimeAsync(60);
      fireEvent.change(prompt, { target: { value: 'cv' } });
      await vi.advanceTimersByTimeAsync(400);

      expect(prompt).toHaveValue('cv');
      expect(log.querySelectorAll('.echo')).toHaveLength(1);
    });
  });
});

describe('Terminal prompt keyboard', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
  });

  it('recalls commands with up and down, ending on what was being typed', async () => {
    const { user, prompt } = setup();
    await user.type(prompt, 'about{Enter}cv{Enter}draft');

    await user.keyboard('{ArrowUp}');
    expect(prompt).toHaveValue('cv');
    await user.keyboard('{ArrowUp}');
    expect(prompt).toHaveValue('about');
    await user.keyboard('{ArrowDown}{ArrowDown}');
    expect(prompt).toHaveValue('draft');
  });

  it('remembers tapped commands too', async () => {
    const { user, prompt, log } = setup();
    await user.click(within(log).getByRole('button', { name: 'about' }));
    await user.click(prompt);

    await user.keyboard('{ArrowUp}');

    expect(prompt).toHaveValue('about');
  });

  it('completes in place with Tab, keeping focus in the prompt', async () => {
    const { user, prompt } = setup();

    await user.type(prompt, 'ab{Tab}');

    expect(prompt).toHaveValue('about');
    expect(prompt).toHaveFocus();
  });

  it('lets Tab move focus on as usual when the prompt is empty, so it is no trap', async () => {
    const { user, prompt } = setup();
    await user.click(prompt);

    await user.tab();

    expect(prompt).not.toHaveFocus();
  });

  it('prints the candidates as tappable commands when several match', async () => {
    const { user, prompt, log, echoes } = setup();

    await user.type(prompt, 'cl{Tab}');

    expect(prompt).toHaveValue('cl');
    expect(echoes().at(-1)).toBe('> cl');
    const entry = log.lastElementChild as HTMLElement;
    expect(
      within(entry)
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(['clear', 'clients', 'close']);
  });

  it('separates the candidates with spaces', async () => {
    const { user, prompt, log } = setup();

    await user.type(prompt, 'cl{Tab}');

    expect(log.lastElementChild?.textContent).toContain('clear clients close');
  });

  it('lists the same candidates once, however often Tab is pressed', async () => {
    const { user, prompt, echoes } = setup();

    await user.type(prompt, 'c{Tab}{Tab}{Tab}');

    expect(echoes()).toEqual(['> home', '> c']);
  });

  it('moves focus on with Tab once the candidates are listed and nothing can advance', async () => {
    const { user, prompt, echoes } = setup();
    await user.type(prompt, 'c{Tab}');
    expect(prompt).toHaveFocus();

    await user.tab();

    expect(prompt).not.toHaveFocus();
    expect(echoes()).toEqual(['> home', '> c']);
  });

  it('lets Tab move focus on when there is nothing to complete', async () => {
    const { user, prompt } = setup();
    await user.type(prompt, 'xyz');

    await user.tab();

    expect(prompt).not.toHaveFocus();
  });

  it('leaves keys alone while an input method is composing', () => {
    const { prompt } = setup();
    fireEvent.change(prompt, { target: { value: 'ab' } });

    fireEvent.keyDown(prompt, { key: 'Tab', isComposing: true });
    fireEvent.keyDown(prompt, { key: 'ArrowUp', isComposing: true });

    expect(prompt).toHaveValue('ab');
  });

  describe('on a desktop', () => {
    beforeEach(() => {
      vi.stubGlobal('matchMedia', (query: string) => ({
        matches: query === '(hover: hover) and (pointer: fine)',
      }));
    });
    afterEach(() => {
      vi.unstubAllGlobals();
    });

    it('focuses the prompt after a mouse tap that changes nothing', async () => {
      const { user, prompt } = setup();
      await user.type(prompt, 'cl{Tab}');

      await user.click(screen.getByRole('button', { name: 'close' }));

      await waitFor(() => expect(prompt).toHaveFocus());
    });

    it('focuses the prompt on load, and again after a mouse tap', async () => {
      const { user, prompt, log } = setup();
      expect(prompt).toHaveFocus();

      await user.click(within(log).getByRole('button', { name: 'about' }));

      await waitFor(() => expect(prompt).toHaveFocus());
    });
  });

  it('does not focus the prompt on load on a touch device', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    try {
      const { prompt } = setup();

      expect(prompt).not.toHaveFocus();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe('Terminal on a phone: top bar and tab list', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
  });

  it('shows the wordmark and the tab counter on tab 1', () => {
    setup();

    expect(within(phoneBar()).getByText('Web3nabled')).toBeInTheDocument();
    expect(within(phoneBar()).getByRole('button', { name: 'Tabs, 1 open' })).toHaveTextContent(
      '[1]',
    );
  });

  it("shows the counter, the tab's path and a close control on another tab", async () => {
    const { user, prompt } = setup();
    await user.type(prompt, 'clients acme{Enter}');
    const bar = phoneBar();

    expect(
      within(bar).getByRole('button', { name: 'Tabs, 2 open, showing tab 2' }),
    ).toHaveTextContent('[2]');
    expect(within(bar).getByText('clients/acme')).toBeInTheDocument();

    await user.click(within(bar).getByRole('button', { name: 'Close tab' }));
    expect(within(phoneBar()).getByRole('button', { name: 'Tabs, 1 open' })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/');
  });

  it('opens the tab list from the counter, and focuses a chosen tab', async () => {
    const { user, prompt } = setup();
    await user.type(prompt, 'clients acme{Enter}about{Enter}');

    await user.click(within(phoneBar()).getByRole('button', { name: 'Tabs, 2 open' }));
    const list = screen.getByRole('dialog', { name: 'Tab list' });
    expect(within(list).getByRole('button', { name: '1 home' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(within(list).queryByRole('button', { name: 'Close tab 1' })).not.toBeInTheDocument();

    await user.click(within(list).getByRole('button', { name: '2 clients/acme' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(window.location.pathname).toBe('/clients/acme');
  });

  it('closes tabs from the list, and closes the list', async () => {
    const { user, prompt } = setup();
    await user.type(prompt, 'clients acme{Enter}');
    await user.click(within(phoneBar()).getByRole('button', { name: /^Tabs, 2 open/ }));
    const list = screen.getByRole('dialog', { name: 'Tab list' });

    await user.click(within(list).getByRole('button', { name: 'Close tab 2' }));
    expect(within(list).getAllByRole('listitem')).toHaveLength(1);

    await user.click(within(list).getByRole('button', { name: 'Close the tab list' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('Terminal on a phone: focus around the tab list', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
  });
  const counter = () => within(phoneBar()).getByRole('button', { name: /^Tabs, / });

  it('makes everything behind the open list inert', async () => {
    const { user, prompt } = setup();
    await user.type(prompt, 'clients acme{Enter}');

    await user.click(counter());

    expect(document.querySelector('main')).toHaveAttribute('inert');
    expect(desktopBar()).toHaveAttribute('inert');
    expect(phoneBar()).toHaveAttribute('inert');
  });

  it('returns focus to the counter after choosing a tab', async () => {
    const { user, prompt } = setup();
    await user.type(prompt, 'clients acme{Enter}about{Enter}');
    await user.click(counter());

    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: '2 clients/acme' }),
    );

    expect(document.querySelector('main')).not.toHaveAttribute('inert');
    expect(counter()).toHaveFocus();
  });

  it("puts focus on the counter after the top bar's close", async () => {
    const { user, prompt } = setup();
    await user.type(prompt, 'clients acme{Enter}');

    await user.click(within(phoneBar()).getByRole('button', { name: 'Close tab' }));

    expect(counter()).toHaveFocus();
  });

  it('keeps focus in the list, on the current tab, after closing one there', async () => {
    const { user, prompt } = setup();
    await user.type(prompt, 'clients acme{Enter}clients globex{Enter}');
    await user.click(counter());
    const list = screen.getByRole('dialog');

    await user.click(within(list).getByRole('button', { name: 'Close tab 3' }));

    expect(within(list).getByRole('button', { name: '2 clients/acme' })).toHaveFocus();
  });
});

describe('Terminal readiness', () => {
  it('marks itself ready once it is live in the browser', () => {
    window.history.replaceState(null, '', '/');
    setup();

    expect(document.querySelector('.terminal')).toHaveAttribute('data-ready');
  });
});

describe('Terminal help', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
  });
  const shows = Object.fromEntries(helpCommands.map((command) => [command, `Shows ${command}`]));
  const withHelp = contentWith({
    help: { shows, keys: 'Fixture keys', html: '<p>Fixture footnote.</p>\n' },
  });

  it('prints the command table, the built-ins, the keys and the footnote', async () => {
    const { user, prompt, log } = setup(withHelp);

    await user.type(prompt, 'help{Enter}');

    const entry = log.lastElementChild as HTMLElement;
    const [commands, builtIns] = within(entry).getAllByRole('table');
    if (!commands || !builtIns) throw new Error('expected two tables');
    expect(
      within(commands)
        .getAllByRole('columnheader')
        .map((h) => h.textContent),
    ).toEqual(['command', 'shows', 'url', 'where']);
    const row = within(commands).getByRole('row', { name: /services <name>/ });
    expect(
      within(row)
        .getAllByRole('cell')
        .map((c) => c.textContent),
    ).toEqual(['services <name>', 'Shows services <name>', '/services/:name', 'tab']);
    expect(within(builtIns).getByRole('row', { name: /back/ })).toHaveTextContent('Shows back');
    expect(entry).toHaveTextContent('Tab ↑ ↓Fixture keys');
    expect(within(entry).getByText('Fixture footnote.')).toBeInTheDocument();
  });

  it('makes commands without placeholders tappable', async () => {
    const { user, prompt, log } = setup(withHelp);
    await user.type(prompt, 'help{Enter}');
    const entry = log.lastElementChild as HTMLElement;

    expect(
      within(entry).queryByRole('button', { name: 'services <name>' }),
    ).not.toBeInTheDocument();
    expect(within(entry).getByRole('button', { name: 'cv --download' })).toBeInTheDocument();
    await user.click(within(entry).getByRole('button', { name: 'about' }));

    expect(window.location.pathname).toBe('/about');
  });

  it('says help has nothing yet without help.md', async () => {
    const { user, prompt, lastOutput } = setup(contentWith());

    await user.type(prompt, 'help{Enter}');

    expect(lastOutput()).toBe('> helphelp: nothing here yet.');
  });
});

describe('Terminal list screens', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
  });

  const copy = (name: string) => ({
    intro: `{count} ${name}. Tap one.`,
    footnote: `Fixture ${name} footnote.`,
    empty: `No ${name} yet.`,
  });
  const lists = {
    services: copy('services'),
    clients: {
      ...copy('clients'),
      intro: '{count client|clients}. Tap one.',
      projects: '{count project|projects}',
    },
    writing: copy('writing'),
  };
  const service = (slug: string, order: number) => ({
    slug,
    name: slug,
    order,
    summary: `Fixture ${slug} summary`,
    html: '',
  });
  const job = (slug: string): Project => ({
    slug,
    client: 'acme',
    title: slug,
    year: '2024',
    role: '',
    order: 1,
    services: [],
    sections: {},
  });
  const listed = contentWith({
    lists,
    services: [service('engineering', 1), service('agile', 2)],
    clients: [
      { ...acme, years: '2023 to 2024', projects: [job('one'), job('two')] },
      { ...globex, sector: 'Retail', projects: [job('three')] },
    ],
    articles: [{ ...article, summary: 'Fixture article summary' }],
  });

  async function run(command: string, withContent = listed) {
    const { user, prompt, log } = setup(withContent);
    await user.type(prompt, `${command}{Enter}`);
    return { user, entry: log.lastElementChild as HTMLElement };
  }

  it('lists the services with the intro and footnote, each tappable', async () => {
    const { user, entry } = await run('services');

    expect(within(entry).getByText('2 services. Tap one.')).toBeInTheDocument();
    expect(
      within(entry)
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(['engineering, Fixture engineering summary', 'agile, Fixture agile summary']);
    expect(within(entry).getByText('Fixture services footnote.')).toBeInTheDocument();
    await user.click(within(entry).getByRole('button', { name: /^agile/ }));

    expect(screen.getByRole('region', { name: 'tab 2, services/agile' })).toBeInTheDocument();
  });

  it('lists the clients as numbered rows: name, sector, projects and years', async () => {
    const { user, entry } = await run('clients');

    expect(within(entry).getByRole('list', { name: '2 clients. Tap one.' })).toBeInTheDocument();
    expect(
      within(entry)
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(['1, Acme, Media, 2 projects, 2023 to 2024', '2, Globex, Retail, 1 project, 2024']);
    expect(within(entry).getByText('Fixture clients footnote.')).toBeInTheDocument();
    await user.click(within(entry).getByRole('button', { name: /^2, ?Globex/ }));

    expect(screen.getByRole('region', { name: 'tab 2, globex' })).toBeInTheDocument();
  });

  it('lists the articles the same way: title, summary and date', async () => {
    const { entry } = await run('writing');

    expect(within(entry).getByRole('list', { name: '1 writing. Tap one.' })).toBeInTheDocument();
    expect(within(entry).getByRole('button').textContent).toBe(
      '1, On Acme, Fixture article summary, 2026-01-01',
    );
  });

  it('picks the singular or plural word for the count', async () => {
    const { entry } = await run('clients', {
      ...listed,
      clients: [{ ...acme, projects: [job('one')] }],
    });

    expect(within(entry).getByRole('list', { name: '1 client. Tap one.' })).toBeInTheDocument();
    expect(within(entry).getByRole('button').textContent).toBe('1, Acme, Media, 1 project, 2024');
  });

  it("prints a list's empty line when it has nothing in it", async () => {
    const { entry } = await run('writing', contentWith({ lists }));

    expect(entry).toHaveTextContent(/^> writingNo writing yet\.$/);
  });

  it('lists without an intro or footnote when lists.md is missing', async () => {
    const { entry } = await run('clients', { ...listed, lists: undefined });

    expect(within(entry).getByRole('list', { name: 'clients' })).toBeInTheDocument();
    // Without lists.md the project count is the number alone.
    expect(
      within(entry)
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(['1, Acme, Media, 2, 2023 to 2024', '2, Globex, Retail, 1, 2024']);
    expect(entry.querySelectorAll('p:not(.echo)')).toHaveLength(0);
  });
});

describe('Terminal CV download', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
  });

  afterEach(() => vi.restoreAllMocks());

  it('downloads cv.pdf once, and prints a link to it', async () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const { user, prompt, log } = setup(contentWith({ cvPdf: true }));

    await user.type(prompt, 'cv --download{Enter}');
    const link = within(log.lastElementChild as HTMLElement).getByRole('link', { name: 'cv.pdf' });

    expect(link).toHaveAttribute('href', '/cv.pdf');
    expect(link).toHaveAttribute('download');
    expect(click).toHaveBeenCalledTimes(1);
    expect(click.mock.contexts[0]).toBe(link);
    await user.type(prompt, 'about{Enter}');
    expect(click).toHaveBeenCalledTimes(1);
  });

  it("offers the download on the cv screen, with cv.md's line, only when there is a cv.pdf", async () => {
    const cv = { title: 'cv', html: '<p>Summary.</p>\n', next: [], download: 'Get the PDF' };
    const { user, prompt, log, view } = setup(contentWith({ cv, cvPdf: true }));
    await user.type(prompt, 'cv{Enter}');
    const entry = log.lastElementChild as HTMLElement;

    expect(within(entry).getByRole('button', { name: 'cv --download' })).toBeInTheDocument();
    expect(entry).toHaveTextContent(/cv --download Get the PDF$/);
    view.unmount();

    const without = setup(contentWith({ cv }));
    await without.user.type(without.prompt, 'cv{Enter}');
    const plain = without.log.lastElementChild as HTMLElement;
    expect(within(plain).queryByRole('button', { name: 'cv --download' })).not.toBeInTheDocument();
  });

  it('prints an empty state when there is no cv.pdf', async () => {
    const { user, prompt, lastOutput } = setup(contentWith());

    await user.type(prompt, 'cv --download{Enter}');

    expect(lastOutput()).toBe('> cv --downloadcv --download: nothing here yet.');
  });
});
