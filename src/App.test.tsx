import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from './App.tsx';
import type { Content } from './content/types.ts';

const content: Content = {
  home: { tagline: 'Fixture tagline.', commands: [] },
  about: undefined,
  cv: undefined,
  contact: undefined,
  services: [],
  clients: [],
  articles: [],
};

describe('App', () => {
  it('shows the terminal under a Web3nabled heading', () => {
    render(<App content={content} />);

    expect(screen.getByRole('heading', { level: 1, name: 'Web3nabled' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Command' })).toBeInTheDocument();
  });
});
