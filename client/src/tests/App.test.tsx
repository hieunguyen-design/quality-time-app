import { render, screen } from '@testing-library/react';
import App from '../App';
import { beforeEach, describe, expect, it, vi } from 'vitest';

describe('App component', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        json: async () => ({ status: 'ok', service: 'quality-time-server' })
      })
    );
  });

  it('renders application title and starter cards', async () => {
    render(<App />);
    expect(screen.getByText('Quality Time')).toBeInTheDocument();
    expect(screen.getByText('Shared Calendars')).toBeInTheDocument();
    expect(screen.getByText('Emoji Stickers')).toBeInTheDocument();
    expect(screen.getByText('Family Groups')).toBeInTheDocument();
    expect(await screen.findByText('Connected to backend')).toBeInTheDocument();
  });
});
