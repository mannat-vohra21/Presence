import { describe, it, expect, vi, afterEach } from 'vitest';
import { cleanup, render, screen, waitFor, fireEvent } from '@testing-library/react';
import HolidaysCard from '../components/HolidaysCard';

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('HolidaysCard (REST API states)', () => {
  it('shows skeleton first, then the holiday list', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [{ date: '2027-01-26', name: 'Republic Day' }],
    }));
    render(<HolidaysCard />);
    expect(screen.getByLabelText('Loading holidays')).toBeTruthy();
    expect(await screen.findByText('Republic Day')).toBeTruthy();
  });

  it('shows an empty state when the API returns no holidays', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => [] }));
    render(<HolidaysCard />);
    expect(await screen.findByText('No upcoming holidays')).toBeTruthy();
  });

  it('shows an error and a Try again button when the request fails', async () => {
    const mock = vi.fn().mockRejectedValue(new Error('Network down'));
    vi.stubGlobal('fetch', mock);
    render(<HolidaysCard />);
    expect(await screen.findByText('Could not load holidays')).toBeTruthy();
    fireEvent.click(screen.getByText('Try again'));
    await waitFor(() => expect(mock).toHaveBeenCalledTimes(2));
  });
});
