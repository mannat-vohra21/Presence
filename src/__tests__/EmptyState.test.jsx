import { describe, it, expect, afterEach } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import EmptyState from '../components/EmptyState';

afterEach(cleanup);

describe('EmptyState', () => {
  it('shows the title and the text', () => {
    render(<EmptyState title="Nothing here" text="Come back later" />);
    expect(screen.getByText('Nothing here')).toBeTruthy();
    expect(screen.getByText('Come back later')).toBeTruthy();
  });
});
