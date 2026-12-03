import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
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
