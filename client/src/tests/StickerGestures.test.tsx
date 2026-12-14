import { render, screen, fireEvent, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  StickerPlacementItem,
  HOLD_TO_DELETE_MS,
} from '../components/StickerPlacementItem';
import { StickerPlacement } from '@quality-time/shared';

function dispatchPointer(
  el: HTMLElement,
  type: 'pointerdown' | 'pointermove' | 'pointerup' | 'pointercancel',
  init: PointerEventInit = {},
) {
  act(() => {
    const evt = new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      button: 0,
      ...init,
    });
    el.dispatchEvent(evt);
  });
}

describe('Sticker Gestures (Part 2)', () => {
  const mockPlacement: StickerPlacement = {
    id: 'plc_1',
    familyId: 'mock-family-1',
    stickerId: 'stk_1',
    date: '2026-12-14',
    name: 'Pizza Night',
    emoji: '🍕',
    x: 50,
    y: 50,
    size: 48,
    createdAt: '2026-12-14T00:00:00.000Z',
  };

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    document.elementsFromPoint = vi.fn().mockReturnValue([]);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('Short click popover interaction', () => {
    it('opens popover on short click (< 5px movement)', () => {
      const onRename = vi.fn();
      const onDelete = vi.fn();
      const onMove = vi.fn();

      render(
        <StickerPlacementItem
          placement={mockPlacement}
          viewType='month'
          onMoveSticker={onMove}
          onRenameSticker={onRename}
          onDeletePlacement={onDelete}
        />,
      );

      const stickerEl = screen.getByRole('button', {
        name: /Pizza Night sticker/i,
      });

      // Pointer down and up in the same spot
      dispatchPointer(stickerEl, 'pointerdown', { clientX: 100, clientY: 100 });
      dispatchPointer(stickerEl, 'pointerup', { clientX: 101, clientY: 101 });

      // Popover dialog should open
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: /Remove/i }),
      ).toBeInTheDocument();
      expect(screen.getByLabelText(/Rename Sticker/i)).toBeInTheDocument();
    });

    it('renames a sticker via popover form', async () => {
      const onRename = vi.fn().mockResolvedValue(undefined);
      const onDelete = vi.fn();
      const onMove = vi.fn();

      render(
        <StickerPlacementItem
          placement={mockPlacement}
          viewType='month'
          onMoveSticker={onMove}
          onRenameSticker={onRename}
          onDeletePlacement={onDelete}
        />,
      );

      const stickerEl = screen.getByRole('button', {
        name: /Pizza Night sticker/i,
      });
      dispatchPointer(stickerEl, 'pointerdown', { clientX: 100, clientY: 100 });
      dispatchPointer(stickerEl, 'pointerup', { clientX: 100, clientY: 100 });

      const input = screen.getByLabelText(/Rename Sticker/i);
      fireEvent.change(input, { target: { value: 'Deep Dish Night' } });

      const saveBtn = screen.getByRole('button', { name: /Save name/i });
      fireEvent.click(saveBtn);

      await vi.advanceTimersByTimeAsync(10);
      expect(onRename).toHaveBeenCalledWith('plc_1', 'Deep Dish Night');
    });

    it('deletes a sticker via popover remove button', async () => {
      const onRename = vi.fn();
      const onDelete = vi.fn().mockResolvedValue(undefined);
      const onMove = vi.fn();

      render(
        <StickerPlacementItem
          placement={mockPlacement}
          viewType='month'
          onMoveSticker={onMove}
          onRenameSticker={onRename}
          onDeletePlacement={onDelete}
        />,
      );

      const stickerEl = screen.getByRole('button', {
        name: /Pizza Night sticker/i,
      });
      dispatchPointer(stickerEl, 'pointerdown', { clientX: 100, clientY: 100 });
      dispatchPointer(stickerEl, 'pointerup', { clientX: 100, clientY: 100 });

      const removeBtn = screen.getByRole('button', { name: /Remove/i });
      fireEvent.click(removeBtn);

      await vi.advanceTimersByTimeAsync(10);
      expect(onDelete).toHaveBeenCalledWith('plc_1');
    });
  });

  describe('Move Drag interaction (>= 5px movement)', () => {
    it('moves a sticker to a new date cell in MonthView', () => {
      const onMove = vi.fn();
      const onRename = vi.fn();
      const onDelete = vi.fn();

      // Create target drop date element
      const targetDropCell = document.createElement('div');
      targetDropCell.setAttribute('data-date', '2026-12-20');
      document.body.appendChild(targetDropCell);

      document.elementsFromPoint = vi.fn().mockReturnValue([targetDropCell]);

      render(
        <StickerPlacementItem
          placement={mockPlacement}
          viewType='month'
          onMoveSticker={onMove}
          onRenameSticker={onRename}
          onDeletePlacement={onDelete}
        />,
      );

      const stickerEl = screen.getByRole('button', {
        name: /Pizza Night sticker/i,
      });

      // Pointer down at 100, 100
      dispatchPointer(stickerEl, 'pointerdown', { clientX: 100, clientY: 100 });

      // Move >= 5px to (120, 120)
      dispatchPointer(stickerEl, 'pointermove', { clientX: 120, clientY: 120 });

      // Release over the target drop cell
      dispatchPointer(stickerEl, 'pointerup', { clientX: 120, clientY: 120 });

      expect(onMove).toHaveBeenCalledWith('plc_1', { date: '2026-12-20' });

      document.body.removeChild(targetDropCell);
    });

    it('moves a sticker with clamped x/y percentages in WeekView', () => {
      const onMove = vi.fn();
      const onRename = vi.fn();
      const onDelete = vi.fn();

      // Create target column body with bounding rect
      const targetColumn = document.createElement('div');
      targetColumn.setAttribute('data-date', '2026-12-15');
      targetColumn.getBoundingClientRect = vi.fn().mockReturnValue({
        left: 200,
        top: 100,
        width: 100,
        height: 500,
        right: 300,
        bottom: 600,
      });
      document.body.appendChild(targetColumn);

      document.elementsFromPoint = vi.fn().mockReturnValue([targetColumn]);

      render(
        <StickerPlacementItem
          placement={mockPlacement}
          viewType='week'
          onMoveSticker={onMove}
          onRenameSticker={onRename}
          onDeletePlacement={onDelete}
        />,
      );

      const stickerEl = screen.getByRole('button', {
        name: /Pizza Night sticker/i,
      });

      dispatchPointer(stickerEl, 'pointerdown', { clientX: 100, clientY: 100 });
      dispatchPointer(stickerEl, 'pointermove', { clientX: 250, clientY: 200 }); // x = (250-200)/100 = 50%, y = (200-100)/500 = 20%
      dispatchPointer(stickerEl, 'pointerup', { clientX: 250, clientY: 200 });

      expect(onMove).toHaveBeenCalledWith('plc_1', {
        date: '2026-12-15',
        x: 50,
        y: 20,
      });

      document.body.removeChild(targetColumn);
    });
  });

  describe('Hold-to-Trash interaction (stationary for 2000ms)', () => {
    it('enters delete-drag mode after 2000ms hold and deletes on trash drop', () => {
      const onMove = vi.fn();
      const onRename = vi.fn();
      const onDelete = vi.fn();
      const onTrashStateChange = vi.fn();

      const trashBinEl = document.createElement('div');
      trashBinEl.setAttribute('data-trash-bin', 'true');
      document.body.appendChild(trashBinEl);

      render(
        <StickerPlacementItem
          placement={mockPlacement}
          viewType='month'
          onMoveSticker={onMove}
          onRenameSticker={onRename}
          onDeletePlacement={onDelete}
          onTrashStateChange={onTrashStateChange}
        />,
      );

      const stickerEl = screen.getByRole('button', {
        name: /Pizza Night sticker/i,
      });

      // Pointer down stationary
      dispatchPointer(stickerEl, 'pointerdown', { clientX: 100, clientY: 100 });

      // Fast-forward 2000ms
      act(() => {
        vi.advanceTimersByTime(HOLD_TO_DELETE_MS);
      });

      // Trash bin should be activated
      expect(onTrashStateChange).toHaveBeenCalledWith(true, false);

      // Drag over trash bin
      document.elementsFromPoint = vi.fn().mockReturnValue([trashBinEl]);
      dispatchPointer(stickerEl, 'pointermove', { clientX: 100, clientY: 500 });

      expect(onTrashStateChange).toHaveBeenCalledWith(true, true);

      // Release on trash bin
      dispatchPointer(stickerEl, 'pointerup', { clientX: 100, clientY: 500 });

      expect(onDelete).toHaveBeenCalledWith('plc_1');

      document.body.removeChild(trashBinEl);
    });

    it('snaps back without deleting if released outside trash bin during hold-to-trash', () => {
      const onDelete = vi.fn();
      const onTrashStateChange = vi.fn();

      document.elementsFromPoint = vi.fn().mockReturnValue([]);

      render(
        <StickerPlacementItem
          placement={mockPlacement}
          viewType='month'
          onMoveSticker={vi.fn()}
          onRenameSticker={vi.fn()}
          onDeletePlacement={onDelete}
          onTrashStateChange={onTrashStateChange}
        />,
      );

      const stickerEl = screen.getByRole('button', {
        name: /Pizza Night sticker/i,
      });

      dispatchPointer(stickerEl, 'pointerdown', { clientX: 100, clientY: 100 });

      act(() => {
        vi.advanceTimersByTime(HOLD_TO_DELETE_MS);
      });

      // Release outside trash bin
      dispatchPointer(stickerEl, 'pointerup', { clientX: 200, clientY: 200 });

      // Should not delete
      expect(onDelete).not.toHaveBeenCalled();
      expect(onTrashStateChange).toHaveBeenCalledWith(false, false);
    });
  });
});
