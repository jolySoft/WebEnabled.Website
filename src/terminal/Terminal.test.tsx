import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { contentWith } from '../test/content.ts';
import { Terminal } from './Terminal.tsx';

const content = contentWith({
  home: {
    tagline: 'Fixture tagline.',
    commands: [
      { command: 'about', description: 'Fixture about line' },
      { command: 'cv', description: 'Fixture cv line' },
    ],
  },
});

function setup() {
  const user = userEvent.setup();
  const view = render(<Terminal content={content} />);
  const prompt = screen.getByRole('textbox', { name: 'Command' });
  const log = screen.getByRole('log');
  const echoes = () => [...log.querySelectorAll('.echo')].map((e) => e.textContent);
  const lastOutput = () => log.lastElementChild?.textContent ?? '';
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

    await user.type(prompt, 'About{Enter}');

    expect(lastOutput()).toBe('> Aboutabout: not available yet.');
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
    window.history.replaceState(null, '', '/about');
    const { echoes, lastOutput } = setup();

    expect(echoes()).toEqual(['> about']);
    expect(lastOutput()).toBe('> aboutabout: not available yet.');
    expect(document.title).toBe('about · Web3nabled');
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
