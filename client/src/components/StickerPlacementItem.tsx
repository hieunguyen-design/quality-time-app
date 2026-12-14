import React, { useState, useRef, useEffect, useCallback } from 'react';
import { StickerPlacement } from '@quality-time/shared';
import { StickerPopover } from './StickerPopover';

export const HOLD_TO_DELETE_MS = 3000;
const DRAG_MOVE_THRESHOLD_PX = 5;

type GestureMode = 'idle' | 'pressed' | 'dragging_move' | 'dragging_delete';

interface StickerPlacementItemProps {
  placement: StickerPlacement;
  viewType: 'month' | 'week';
  onMoveSticker: (id: string, updates: { date: string; x?: number; y?: number }) => void;
  onRenameSticker: (id: string, newName: string) => Promise<void>;
  onDeletePlacement: (id: string) => Promise<void>;
  onTrashStateChange?: (visible: boolean, isHovered: boolean) => void;
}

export const StickerPlacementItem: React.FC<StickerPlacementItemProps> = ({
  placement,
  viewType,
  onMoveSticker,
  onRenameSticker,
  onDeletePlacement,
  onTrashStateChange
}) => {
  const [mode, setMode] = useState<GestureMode>('idle');
  const modeRef = useRef<GestureMode>('idle');

  const [pointerPos, setPointerPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [holdProgress, setHoldProgress] = useState<number>(0);
  const [popoverAnchor, setPopoverAnchor] = useState<DOMRect | null>(null);

  const itemRef = useRef<HTMLDivElement>(null);
  const startPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const holdTimerRef = useRef<number | null>(null);
  const progressIntervalRef = useRef<number | null>(null);
  const hoveredDateElRef = useRef<HTMLElement | null>(null);

  const setGestureMode = useCallback((newMode: GestureMode) => {
    modeRef.current = newMode;
    setMode(newMode);
  }, []);

  // Clear all pending timers and progress animations
  const clearTimers = useCallback(() => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (progressIntervalRef.current !== null) {
      window.clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }
    setHoldProgress(0);
  }, []);

  // Clear any hovered drop-target highlight
  const clearHoveredHighlight = useCallback(() => {
    if (hoveredDateElRef.current) {
      hoveredDateElRef.current.classList.remove('ring-2', 'ring-indigo-400', 'bg-indigo-50/70');
      hoveredDateElRef.current = null;
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearTimers();
      clearHoveredHighlight();
    };
  }, [clearTimers, clearHoveredHighlight]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Only primary button (allow 0 or undefined in tests)
    if (e.button !== undefined && e.button !== 0) return;
    e.stopPropagation();

    // Capture pointer safely
    if (typeof e.currentTarget.setPointerCapture === 'function') {
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignored in test / unsupported environments
      }
    }

    startPosRef.current = { x: e.clientX, y: e.clientY };
    setPointerPos({ x: e.clientX, y: e.clientY });
    setGestureMode('pressed');

    clearTimers();

    // Subtle progress indicator update
    const startTime = Date.now();
    progressIntervalRef.current = window.setInterval(() => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(1, elapsed / HOLD_TO_DELETE_MS);
      setHoldProgress(progress);
    }, 50);

    // 3000ms timer for Hold-to-Trash
    holdTimerRef.current = window.setTimeout(() => {
      clearTimers();
      setGestureMode('dragging_delete');
      onTrashStateChange?.(true, false);
    }, HOLD_TO_DELETE_MS);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (modeRef.current === 'idle') return;
    e.stopPropagation();

    const currentX = e.clientX ?? 0;
    const currentY = e.clientY ?? 0;
    setPointerPos({ x: currentX, y: currentY });

    const dist = Math.hypot(
      currentX - startPosRef.current.x,
      currentY - startPosRef.current.y
    );

    // If pressed and moved >= 5px before 3000ms -> transition to MOVE DRAG
    if (modeRef.current === 'pressed' && dist >= DRAG_MOVE_THRESHOLD_PX) {
      clearTimers();
      setGestureMode('dragging_move');
    }

    if (modeRef.current === 'dragging_move') {
      // Highlight hovered [data-date] drop target
      const elements = document.elementsFromPoint(currentX, currentY);
      const targetEl = elements.find((el) => el.hasAttribute('data-date')) as HTMLElement | undefined;

      if (targetEl !== hoveredDateElRef.current) {
        clearHoveredHighlight();
        if (targetEl) {
          targetEl.classList.add('ring-2', 'ring-indigo-400', 'bg-indigo-50/70');
          hoveredDateElRef.current = targetEl;
        }
      }
    } else if (modeRef.current === 'dragging_delete') {
      // Highlight trash bin if hovered
      const elements = document.elementsFromPoint(currentX, currentY);
      const isOverTrash = elements.some((el) => el.hasAttribute('data-trash-bin'));
      onTrashStateChange?.(true, isOverTrash);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (modeRef.current === 'idle') return;
    e.stopPropagation();

    if (typeof e.currentTarget.releasePointerCapture === 'function') {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignored
      }
    }

    clearTimers();
    clearHoveredHighlight();

    const currentMode = modeRef.current;
    const currentX = e.clientX ?? 0;
    const currentY = e.clientY ?? 0;
    const dist = Math.hypot(
      currentX - startPosRef.current.x,
      currentY - startPosRef.current.y
    );

    setGestureMode('idle');
    onTrashStateChange?.(false, false);

    // 1. SHORT CLICK (< 5px movement and released before 3000ms hold)
    if (currentMode === 'pressed' && dist < DRAG_MOVE_THRESHOLD_PX) {
      if (itemRef.current) {
        setPopoverAnchor(itemRef.current.getBoundingClientRect());
      }
      return;
    }

    // 2. MOVE DRAG
    if (currentMode === 'dragging_move') {
      const elements = document.elementsFromPoint(currentX, currentY);
      const targetEl = elements.find((el) => el.hasAttribute('data-date')) as HTMLElement | undefined;

      if (!targetEl) {
        // Dropped outside calendar -> snap back
        return;
      }

      const targetDate = targetEl.getAttribute('data-date');
      if (!targetDate) return;

      if (viewType === 'month') {
        // MonthView: if dropped on different date, move it; if same date or outside, snap back
        if (targetDate !== placement.date) {
          onMoveSticker(placement.id, { date: targetDate });
        }
      } else {
        // WeekView: calculate clamped 0-100% x/y from column body
        const rect = targetEl.getBoundingClientRect();
        const width = rect.width || 1;
        const height = rect.height || 1;
        const xPercent = Math.max(0, Math.min(100, Math.round(((currentX - rect.left) / width) * 100)));
        const yPercent = Math.max(0, Math.min(100, Math.round(((currentY - rect.top) / height) * 100)));

        onMoveSticker(placement.id, {
          date: targetDate,
          x: xPercent,
          y: yPercent
        });
      }
      return;
    }

    // 3. HOLD-TO-TRASH DELETE DRAG
    if (currentMode === 'dragging_delete') {
      const elements = document.elementsFromPoint(currentX, currentY);
      const isOverTrash = elements.some((el) => el.hasAttribute('data-trash-bin'));

      if (isOverTrash) {
        onDeletePlacement(placement.id);
      }
      // If released elsewhere, snaps back without changing date
    }
  };

  const handlePointerCancel = () => {
    clearTimers();
    clearHoveredHighlight();
    setGestureMode('idle');
    onTrashStateChange?.(false, false);
  };

  const isDragging = mode === 'dragging_move' || mode === 'dragging_delete';

  // Base styles depending on view type
  const baseStyle: React.CSSProperties =
    viewType === 'week'
      ? {
          position: 'absolute',
          left: `${placement.x}%`,
          top: `${placement.y}%`,
          transform: 'translate(-50%, -50%)',
          pointerEvents: 'auto',
          touchAction: 'none'
        }
      : {
          pointerEvents: 'auto',
          touchAction: 'none'
        };

  return (
    <>
      {/* Placed Sticker DOM Element */}
      <div
        ref={itemRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onContextMenu={(e) => e.preventDefault()}
        style={baseStyle}
        role="button"
        tabIndex={0}
        aria-label={`${placement.name} sticker`}
        title={`${placement.name} (Click to edit, drag to move, hold 3s to trash)`}
        className={`relative inline-flex items-center justify-center cursor-grab active:cursor-grabbing select-none transition-transform ${
          isDragging ? 'opacity-25 scale-90' : 'hover:scale-115'
        } ${
          viewType === 'month'
            ? 'p-0.5 rounded-md bg-white/95 border border-slate-200/90 shadow-2xs'
            : 'p-1 rounded-lg bg-white/95 border border-slate-200 shadow-xs ring-1 ring-slate-900/5'
        }`}
      >
        {/* Hold progress ring indicator */}
        {mode === 'pressed' && holdProgress > 0 && (
          <div
            className="absolute inset-0 rounded-full border-2 border-red-500 animate-pulse pointer-events-none"
            style={{
              clipPath: `inset(${100 - holdProgress * 100}% 0 0 0)`
            }}
          />
        )}

        <span
          className={`leading-none ${
            viewType === 'month' ? 'text-sm' : 'text-base sm:text-lg'
          }`}
        >
          {placement.emoji}
        </span>
      </div>

      {/* Floating Clone Under Cursor when Dragging */}
      {isDragging && (
        <div
          style={{
            position: 'fixed',
            left: `${pointerPos.x}px`,
            top: `${pointerPos.y}px`,
            transform: 'translate(-50%, -50%)',
            pointerEvents: 'none',
            zIndex: 9999
          }}
          className={`flex items-center space-x-1.5 px-2.5 py-1.5 rounded-xl shadow-2xl backdrop-blur-xs border transition-all animate-in zoom-in-110 duration-100 ${
            mode === 'dragging_delete'
              ? 'bg-red-500 text-white border-red-600 scale-125 ring-4 ring-red-300'
              : 'bg-white text-slate-900 border-slate-300 scale-110 ring-2 ring-indigo-400'
          }`}
        >
          <span className="text-2xl leading-none">{placement.emoji}</span>
          <span className="text-xs font-bold truncate max-w-[120px]">
            {placement.name}
          </span>
        </div>
      )}

      {/* Popover on Short Click */}
      {popoverAnchor && (
        <StickerPopover
          placement={placement}
          anchorRect={popoverAnchor}
          onRename={onRenameSticker}
          onDelete={onDeletePlacement}
          onClose={() => setPopoverAnchor(null)}
        />
      )}
    </>
  );
};
