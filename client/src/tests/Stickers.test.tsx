import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import App from '../App';
import { StickerPanel } from '../components/StickerPanel';
import { Sticker } from '@quality-time/shared';

describe('Stickers Feature', () => {
  const mockStickers: Sticker[] = [
    {
      id: 'stk_1',
      familyId: 'mock-family-1',
      emoji: '🍕',
      name: 'Pizza Night',
      createdAt: '2026-12-12T00:00:00.000Z',
    },
    {
      id: 'stk_2',
      familyId: 'mock-family-1',
      emoji: '⚽',
      name: 'Soccer Game',
      createdAt: '2026-12-12T00:00:00.000Z',
    },
  ];

  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((url: string, options?: RequestInit) => {
        if (
          url.includes('/api/stickers') &&
          (!options || options.method === 'GET')
        ) {
          return Promise.resolve({
            ok: true,
            json: async () => mockStickers,
          });
        }
        if (
          url.includes('/api/sticker-placements') &&
          (!options || options.method === 'GET')
        ) {
          return Promise.resolve({
            ok: true,
            json: async () => [],
          });
        }
        if (url.includes('/api/stickers') && options?.method === 'POST') {
          const body = JSON.parse(options.body as string);
          return Promise.resolve({
            ok: true,
            json: async () => ({
              id: 'stk_new',
              familyId: 'mock-family-1',
              emoji: body.emoji,
              name: body.name,
              createdAt: new Date().toISOString(),
            }),
          });
        }
        if (
          url.includes('/api/sticker-placements') &&
          options?.method === 'POST'
        ) {
          const body = JSON.parse(options.body as string);
          return Promise.resolve({
            ok: true,
            json: async () => ({
              id: 'plc_new',
              familyId: 'mock-family-1',
              stickerId: body.stickerId,
              date: body.date,
              emoji: '🍕',
              name: 'Pizza Night',
              x: body.x ?? 50,
              y: body.y ?? 50,
              createdAt: new Date().toISOString(),
            }),
          });
        }
        return Promise.resolve({
          ok: true,
          json: async () => ({}),
        });
      }),
    );
  });

  describe('StickerPanel component', () => {
    it('renders saved stickers and handles sticker selection', () => {
      const onSelect = vi.fn();
      const onCreate = vi.fn();
      const onDelete = vi.fn();

      render(
        <StickerPanel
          stickers={mockStickers}
          selectedSticker={null}
          onSelectSticker={onSelect}
          onCreateSticker={onCreate}
          onDeleteSticker={onDelete}
          isOpen={true}
          onClose={vi.fn()}
        />,
      );

      expect(screen.getByText('Pizza Night')).toBeInTheDocument();
      expect(screen.getByText('Soccer Game')).toBeInTheDocument();

      // Click on sticker to select
      fireEvent.click(screen.getByText('Pizza Night'));
      expect(onSelect).toHaveBeenCalledWith(mockStickers[0]);
    });

    it('submits form to create a new reusable sticker', async () => {
      const onCreate = vi.fn().mockResolvedValue(undefined);

      render(
        <StickerPanel
          stickers={[]}
          selectedSticker={null}
          onSelectSticker={vi.fn()}
          onCreateSticker={onCreate}
          onDeleteSticker={vi.fn()}
          isOpen={true}
          onClose={vi.fn()}
        />,
      );

      const nameInput = screen.getByLabelText(/Sticker Name/i);
      fireEvent.change(nameInput, { target: { value: 'Chores' } });

      // Click preset emoji '🧹'
      const broomButton = screen.getByText('🧹');
      fireEvent.click(broomButton);

      // Submit
      const submitButton = screen.getByRole('button', { name: /Add Sticker/i });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(onCreate).toHaveBeenCalledWith('🧹', 'Chores');
      });
    });
  });

  describe('Full Sticker Placement in App', () => {
    it('selects a sticker and clicks a date cell to place it', async () => {
      render(<App />);

      // Wait for stickers to be loaded from fetch
      await waitFor(() => {
        expect(screen.getByText('Pizza Night')).toBeInTheDocument();
      });

      // Select Pizza Night sticker
      fireEvent.click(screen.getByText('Pizza Night'));

      // Find day cells in MonthView and click one
      const dateCells = screen.getAllByRole('gridcell');
      expect(dateCells.length).toBeGreaterThan(0);

      // Click first date cell to place sticker
      fireEvent.click(dateCells[0]);

      // Placed sticker emoji with aria-label should render
      await waitFor(() => {
        expect(
          screen.getByLabelText('Pizza Night sticker'),
        ).toBeInTheDocument();
      });
    });
  });
});
