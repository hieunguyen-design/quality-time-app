import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { StickerPlacement } from '@quality-time/shared';
import { StickerPopover } from './StickerPopover';

export const HOLD_TO_DELETE_MS = 1000;
const DRAG_MOVE_THRESHOLD_PX = 5;

type GestureMode = 'idle' | 'pressed' | 'dragging_move' | 'dragging_delete';

interface StickerPlacementItemProps {
  placement: StickerPlacement;
  viewType: 'month' | 'week';
  onMoveSticker: (
    id: string,
    updates: { date: string; x?: number; y?: number },
  ) => void;
  onRenameSticker: (id: string, newName: string) => Promise<void>;
  onDeletePlacement: (id: string) => Promise<void>;
  onResizeSticker?: (id: string, size: number) => Promise<void>;
  onTrashStateChange?: (visible: boolean, isHovered: boolean) => void;
}

export const StickerPlacementItem: React.FC<StickerPlacementItemProps> = ({
  placement,
  viewType,
  onMoveSticker,
  onRenameSticker,
  onDeletePlacement,
  onResizeSticker,
  onTrashStateChange,
}) => {
  const [mode, setMode] = useState<GestureMode>('idle');
  const [popoverAnchor, setPopoverAnchor] = useState<DOMRect | null>(null);

  const [previewSize, setPreviewSize] = useState<number | null>(null);

  useEffect(() => {
    if (previewSize !== null && placement.size === previewSize) {
      setPreviewSize(null);
    }
  }, [placement.size, previewSize]);

  const effectiveSize = previewSize ?? placement.size ?? 48;

  // Mutable drag state in useRef (never as effect dependencies)
  const itemRef = useRef<HTMLDivElement>(null);
  const floatingRef = useRef<HTMLDivElement>(null);
  const startXRef = useRef<number>(0);
  const startYRef = useRef<number>(0);
  const lastXRef = useRef<number>(0);
  const lastYRef = useRef<number>(0);
  const lastPointerPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const currentModeRef = useRef<GestureMode>('idle');
  const holdTimerIdRef = useRef<number | null>(null);
  const hoveredDateRef = useRef<string | null>(null);
  const isOverTrashRef = useRef<boolean>(false);
  const hoveredDateElRef = useRef<HTMLElement | null>(null);
  const didDragRef = useRef<boolean>(false);

  const listenersRef = useRef<{
    move: ((e: PointerEvent) => void) | null;
    up: ((e: PointerEvent) => void) | null;
    cancel: (() => void) | null;
    blur: (() => void) | null;
  }>({
    move: null,
    up: null,
    cancel: null,
    blur: null,
  });

  const propsRef = useRef({
    placement,
    viewType,
    onMoveSticker,
    onRenameSticker,
    onDeletePlacement,
    onResizeSticker,
    onTrashStateChange,
  });
  propsRef.current = {
    placement,
    viewType,
    onMoveSticker,
    onRenameSticker,
    onDeletePlacement,
    onResizeSticker,
    onTrashStateChange,
  };

  // Clear any hovered drop-target highlight
  const clearHoveredHighlight = useCallback(() => {
    if (hoveredDateElRef.current) {
      hoveredDateElRef.current.classList.remove(
        'ring-2',
        'ring-indigo-400',
        'bg-indigo-50/70',
      );
      hoveredDateElRef.current = null;
    }
    hoveredDateRef.current = null;
  }, []);

  // Update hovered date in move-drag mode (only called when date string changes)
  const setHoveredDate = useCallback(
    (nextDate: string | null, targetEl?: HTMLElement | null) => {
      hoveredDateRef.current = nextDate;
      if (hoveredDateElRef.current) {
        hoveredDateElRef.current.classList.remove(
          'ring-2',
          'ring-indigo-400',
          'bg-indigo-50/70',
        );
        hoveredDateElRef.current = null;
      }
      const el =
        targetEl ||
        (nextDate
          ? (document.querySelector(
              `[data-date="${nextDate}"]`,
            ) as HTMLElement | null)
          : null);
      if (el) {
        el.classList.add('ring-2', 'ring-indigo-400', 'bg-indigo-50/70');
        hoveredDateElRef.current = el;
      }
    },
    [],
  );

  // Check if pointer is over the fixed trash bin via getBoundingClientRect() with 16px forgiveness padding
  const checkIsOverTrash = useCallback(
    (clientX: number, clientY: number): boolean => {
      const binEl = document.querySelector('[data-trash-bin="true"]');
      if (!binEl) return false;
      const rect = binEl.getBoundingClientRect();
      const PADDING = 16;
      if (rect.width > 0 || rect.height > 0) {
        return (
          clientX >= rect.left - PADDING &&
          clientX <= rect.right + PADDING &&
          clientY >= rect.top - PADDING &&
          clientY <= rect.bottom + PADDING
        );
      }
      // Fallback for tests/environments where JSDOM doesn't compute layout rects
      if (typeof document.elementsFromPoint === 'function') {
        return document.elementsFromPoint(clientX, clientY).includes(binEl);
      }
      return false;
    },
    [],
  );

  // Update trash hover state only when boolean value actually flips
  const setIsOverTrash = useCallback((next: boolean) => {
    isOverTrashRef.current = next;
    propsRef.current.onTrashStateChange?.(true, next);
  }, []);

  // Single cleanup helper: removes window listeners, clears timer, resets modes and highlights
  const cleanup = useCallback(() => {
    if (holdTimerIdRef.current !== null) {
      window.clearTimeout(holdTimerIdRef.current);
      holdTimerIdRef.current = null;
    }

    if (listenersRef.current.move) {
      window.removeEventListener('pointermove', listenersRef.current.move);
      listenersRef.current.move = null;
    }
    if (listenersRef.current.up) {
      window.removeEventListener('pointerup', listenersRef.current.up);
      listenersRef.current.up = null;
    }
    if (listenersRef.current.cancel) {
      window.removeEventListener('pointercancel', listenersRef.current.cancel);
      listenersRef.current.cancel = null;
    }
    if (listenersRef.current.blur) {
      window.removeEventListener('blur', listenersRef.current.blur);
      listenersRef.current.blur = null;
    }

    clearHoveredHighlight();

    if (
      isOverTrashRef.current ||
      currentModeRef.current === 'dragging_delete'
    ) {
      isOverTrashRef.current = false;
      propsRef.current.onTrashStateChange?.(false, false);
    }

    currentModeRef.current = 'idle';
    setMode('idle');
  }, [clearHoveredHighlight]);

  // Cleanup on component unmount
  useEffect(() => {
    return () => {
      cleanup();
    };
  }, [cleanup]);

  // Suppress trailing click after move-drag or delete-drag
  useEffect(() => {
    const handleWindowClickCapture = (e: MouseEvent) => {
      if (didDragRef.current) {
        e.stopPropagation();
        e.preventDefault();
        didDragRef.current = false;
      }
    };
    window.addEventListener('click', handleWindowClickCapture, true);
    return () => {
      window.removeEventListener('click', handleWindowClickCapture, true);
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Only primary button (allow 0 or undefined in tests)
    if (e.button !== undefined && e.button !== 0) return;

    // Ignore if originating from inside the popover
    if ((e.target as HTMLElement)?.closest?.('[role="dialog"]')) return;

    // Stop propagation so clicking an existing sticker doesn't trigger calendar click-to-place
    e.stopPropagation();

    // Reset any previous state cleanly
    cleanup();

    const startX = e.clientX ?? 0;
    const startY = e.clientY ?? 0;
    startXRef.current = startX;
    startYRef.current = startY;
    lastXRef.current = startX;
    lastYRef.current = startY;
    lastPointerPosRef.current = { x: startX, y: startY };
    didDragRef.current = false;
    hoveredDateRef.current = null;
    isOverTrashRef.current = false;

    currentModeRef.current = 'pressed';
    setMode('pressed');

    // Single 2000ms timer for Hold-to-Trash (no JS interval/rAF loop)
    holdTimerIdRef.current = window.setTimeout(() => {
      holdTimerIdRef.current = null;
      currentModeRef.current = 'dragging_delete';
      didDragRef.current = true;
      setMode('dragging_delete');
      propsRef.current.onTrashStateChange?.(true, false);
      if (floatingRef.current) {
        floatingRef.current.style.transform = `translate3d(${lastXRef.current}px, ${lastYRef.current}px, 0) translate(-50%, -50%)`;
      }
    }, HOLD_TO_DELETE_MS);

    // Window pointer listeners attached imperatively in onPointerDown
    const onWindowPointerMove = (moveEvt: PointerEvent) => {
      if (currentModeRef.current === 'idle') return;
      moveEvt.stopPropagation();

      const currentX = moveEvt.clientX ?? 0;
      const currentY = moveEvt.clientY ?? 0;
      lastXRef.current = currentX;
      lastYRef.current = currentY;
      lastPointerPosRef.current = { x: currentX, y: currentY };

      const dist = Math.hypot(
        currentX - startXRef.current,
        currentY - startYRef.current,
      );

      // If pressed and moved >= 5px before 2000ms -> transition to MOVE DRAG
      if (
        currentModeRef.current === 'pressed' &&
        dist >= DRAG_MOVE_THRESHOLD_PX
      ) {
        if (holdTimerIdRef.current !== null) {
          window.clearTimeout(holdTimerIdRef.current);
          holdTimerIdRef.current = null;
        }
        currentModeRef.current = 'dragging_move';
        didDragRef.current = true;
        setMode('dragging_move');
        if (floatingRef.current) {
          floatingRef.current.style.transform = `translate3d(${currentX}px, ${currentY}px, 0) translate(-50%, -50%)`;
        }
      }

      // Position floating sticker directly via DOM ref to avoid re-rendering React on every pixel
      if (floatingRef.current) {
        floatingRef.current.style.transform = `translate3d(${currentX}px, ${currentY}px, 0) translate(-50%, -50%)`;
      }

      if (currentModeRef.current === 'dragging_move') {
        const elements = document.elementsFromPoint(currentX, currentY);
        const targetEl = elements.find((el) => el.hasAttribute('data-date')) as
          | HTMLElement
          | undefined;
        const nextDate = targetEl?.getAttribute('data-date') ?? null;

        // Only call setHoveredDate when [data-date] string actually changes
        if (nextDate !== hoveredDateRef.current) {
          setHoveredDate(nextDate, targetEl);
        }
      } else if (currentModeRef.current === 'dragging_delete') {
        // Query [data-trash-bin="true"] bounding rect (no elementsFromPoint on pointermove)
        const isOver = checkIsOverTrash(currentX, currentY);
        if (isOver !== isOverTrashRef.current) {
          setIsOverTrash(isOver);
        }
      }
    };

    const onWindowPointerUp = (upEvt: PointerEvent) => {
      if (currentModeRef.current === 'idle') return;
      upEvt.stopPropagation();

      const currentMode = currentModeRef.current;
      const currentX = upEvt.clientX ?? 0;
      const currentY = upEvt.clientY ?? 0;
      const dist = Math.hypot(
        currentX - startXRef.current,
        currentY - startYRef.current,
      );

      // 1. SHORT CLICK (< 5px movement and released before 2000ms hold)
      if (currentMode === 'pressed' && dist < DRAG_MOVE_THRESHOLD_PX) {
        cleanup();
        if (itemRef.current) {
          const rect = itemRef.current.getBoundingClientRect();
          setPopoverAnchor((prev) => (prev ? null : rect));
        }
        return;
      }

      // 2. MOVE DRAG
      if (currentMode === 'dragging_move') {
        const elements = document.elementsFromPoint(currentX, currentY);
        const targetEl = elements.find((el) => el.hasAttribute('data-date')) as
          | HTMLElement
          | undefined;
        const targetDate = targetEl?.getAttribute('data-date');

        cleanup();

        if (!targetEl || !targetDate) {
          // Dropped outside calendar -> snap back
          return;
        }

        const {
          viewType: currentViewType,
          placement: currentPlacement,
          onMoveSticker: currentOnMove,
        } = propsRef.current;
        if (currentViewType === 'month') {
          if (targetDate !== currentPlacement.date) {
            currentOnMove(currentPlacement.id, { date: targetDate });
          }
        } else {
          const rect = targetEl.getBoundingClientRect();
          const width = rect.width || 1;
          const height = rect.height || 1;
          const xPercent = Math.max(
            0,
            Math.min(100, Math.round(((currentX - rect.left) / width) * 100)),
          );
          const yPercent = Math.max(
            0,
            Math.min(100, Math.round(((currentY - rect.top) / height) * 100)),
          );

          currentOnMove(currentPlacement.id, {
            date: targetDate,
            x: xPercent,
            y: yPercent,
          });
        }
        return;
      }

      // 3. HOLD-TO-TRASH DELETE DRAG
      if (currentMode === 'dragging_delete') {
        const isOver = checkIsOverTrash(currentX, currentY);
        cleanup();
        if (isOver) {
          propsRef.current.onDeletePlacement(propsRef.current.placement.id);
        }
        return;
      }

      cleanup();
    };

    const onWindowPointerCancel = () => {
      cleanup();
    };

    const onWindowBlur = () => {
      cleanup();
    };

    listenersRef.current = {
      move: onWindowPointerMove,
      up: onWindowPointerUp,
      cancel: onWindowPointerCancel,
      blur: onWindowBlur,
    };

    window.addEventListener('pointermove', onWindowPointerMove);
    window.addEventListener('pointerup', onWindowPointerUp);
    window.addEventListener('pointercancel', onWindowPointerCancel);
    window.addEventListener('blur', onWindowBlur);
  };

  const isDragging = mode === 'dragging_move' || mode === 'dragging_delete';

  useEffect(() => {
    if (isDragging && floatingRef.current) {
      floatingRef.current.style.transform = `translate3d(${lastXRef.current}px, ${lastYRef.current}px, 0) translate(-50%, -50%)`;
    }
  }, [isDragging]);

  // Base styles depending on view type
  const baseStyle: React.CSSProperties =
    viewType === 'week'
      ? {
          position: 'absolute',
          left: `${placement.x}%`,
          top: `${placement.y}%`,
          transform: 'translate(-50%, -50%)',
          fontSize: `${effectiveSize}px`,
          pointerEvents: isDragging ? 'none' : 'auto',
          touchAction: 'none',
          background: 'transparent',
          border: 'none',
          opacity: isDragging ? 0 : 1,
        }
      : {
          pointerEvents: isDragging ? 'none' : 'auto',
          touchAction: 'none',
          background: 'transparent',
          border: 'none',
          opacity: isDragging ? 0 : 1,
        };

  return (
    <>
      {/* Placed Sticker DOM Element */}
      <div
        ref={itemRef}
        onPointerDown={handlePointerDown}
        onClick={(e) => {
          e.stopPropagation();
          if (didDragRef.current) {
            e.preventDefault();
            didDragRef.current = false;
          }
        }}
        onContextMenu={(e) => e.preventDefault()}
        style={baseStyle}
        role='button'
        tabIndex={0}
        aria-label={`${placement.name} sticker`}
        title={mode === 'idle' ? placement.name : undefined}
        className={`relative inline-flex items-center justify-center cursor-grab active:cursor-grabbing select-none transition-transform bg-transparent border-0 shadow-none p-0 ${
          viewType === 'month'
            ? 'sticker-die-cut-month'
            : 'sticker-die-cut-week'
        } ${isDragging ? 'opacity-0 pointer-events-none is-dragging' : 'hover:scale-110'} ${
          mode === 'pressed' ? 'is-active' : ''
        }`}
      >
        {/* Hold progress ring indicator driven purely by CSS animation */}
        {mode === 'pressed' && (
          <>
            <style>{`
              @keyframes holdProgressRingAnim {
                from {
                  stroke-dashoffset: 125.66;
                }
                to {
                  stroke-dashoffset: 0;
                }
              }
            `}</style>
            <svg
              style={{
                position: 'absolute',
                left: '50%',
                top: '50%',
                transform: 'translate(-50%, -50%)',
                width: 'calc(100% + 12px)',
                height: 'calc(100% + 12px)',
                minWidth: '36px',
                minHeight: '36px',
                pointerEvents: 'none',
              }}
              className='overflow-visible'
              viewBox='0 0 44 44'
              aria-hidden='true'
            >
              <circle
                cx='22'
                cy='22'
                r='20'
                fill='none'
                stroke='#ef4444'
                strokeWidth='2.5'
                strokeDasharray='125.66'
                strokeDashoffset='125.66'
                transform='rotate(-90 22 22)'
                style={{
                  animation: `holdProgressRingAnim ${HOLD_TO_DELETE_MS}ms linear forwards`,
                }}
              />
            </svg>
          </>
        )}

        <span
          className={`leading-none select-none inline-block transition-transform duration-100 ${
            mode === 'pressed' ? 'scale-95' : ''
          } ${viewType === 'month' ? 'text-base' : ''}`}
          style={
            viewType === 'week' ? { fontSize: `${effectiveSize}px` } : undefined
          }
        >
          {placement.emoji}
        </span>
      </div>

      {/* Floating Clone Under Cursor when Dragging Portaled to document.body */}
      {isDragging &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={(el) => {
              floatingRef.current = el;
              if (el) {
                el.style.transform = `translate3d(${lastXRef.current}px, ${lastYRef.current}px, 0) translate(-50%, -50%)`;
              }
            }}
            style={{
              position: 'fixed',
              left: 0,
              top: 0,
              margin: 0,
              pointerEvents: 'none',
              zIndex: 60,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              lineHeight: 1,
              transform: `translate3d(${lastXRef.current}px, ${lastYRef.current}px, 0) translate(-50%, -50%)`,
            }}
          >
            <span
              className={`select-none leading-none inline-flex items-center justify-center transition-transform duration-100 ${
                mode === 'dragging_delete' ? 'scale-125' : 'scale-110'
              } ${viewType === 'month' ? 'text-2xl' : ''}`}
              style={{
                fontSize:
                  viewType === 'week' ? `${effectiveSize}px` : undefined,
                transform:
                  mode === 'dragging_delete' ? 'scale(1.25)' : 'scale(1.1)',
                filter:
                  mode === 'dragging_delete'
                    ? 'drop-shadow(0 4px 12px rgba(239, 68, 68, 0.6))'
                    : 'drop-shadow(0 4px 10px rgba(0, 0, 0, 0.25))',
              }}
            >
              {placement.emoji}
            </span>
          </div>,
          document.body,
        )}

      {/* Popover on Short Click */}
      {popoverAnchor && (
        <StickerPopover
          placement={{
            ...placement,
            size: effectiveSize,
          }}
          anchorRect={popoverAnchor}
          anchorEl={itemRef.current}
          onRename={onRenameSticker}
          onDelete={onDeletePlacement}
          onResize={async (id, size) => {
            try {
              if (onResizeSticker) {
                await onResizeSticker(id, size);
              }
            } finally {
              setPreviewSize(null);
            }
          }}
          onPreviewResize={(size) => {
            setPreviewSize(size);
          }}
          onClose={() => {
            setPopoverAnchor(null);
          }}
        />
      )}
    </>
  );
};
