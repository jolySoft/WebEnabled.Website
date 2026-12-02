import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from './App.tsx';

describe('App', () => {
  it('shows the Web3nabled heading', () => {
    render(<App />);

    expect(screen.getByRole('heading', { level: 1, name: 'Web3nabled' })).toBeInTheDocument();
  });

  it('says hello to the world', () => {
    render(<App />);

    expect(screen.getByText('Hello, world')).toBeInTheDocument();
  });
});
