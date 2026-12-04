import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from './App.tsx';
import { contentWith } from './test/content.ts';

const content = contentWith({ home: { tagline: 'Fixture tagline.', commands: [] } });

describe('App', () => {
  it('shows the terminal under a Web3nabled heading', () => {
    render(<App content={content} path="/" />);

    expect(screen.getByRole('heading', { level: 1, name: 'Web3nabled' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Command' })).toBeInTheDocument();
  });
});
