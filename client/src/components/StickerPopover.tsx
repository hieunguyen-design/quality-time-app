import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { StickerPlacement } from '@quality-time/shared';
import { X, Trash2, Check } from 'lucide-react';
import { updateStickerPlacement } from '../api/stickerApi';

interface StickerPopoverProps {
  placement: StickerPlacement;
  anchorRect: DOMRect | null;
  anchorEl?: HTMLElement | null;
  onRename: (id: string, newName: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onResize?: (id: string, size: number) => Promise<void>;
  onPreviewResize?: (size: number) => void;
  onClose: () => void;
}

export const StickerPopover: React.FC<StickerPopoverProps> = ({
  placement,
  anchorRect,
  anchorEl,
  onRename,
  onDelete,
  onResize,
  onPreviewResize,
  onClose
}) => {
  const [name, setName] = useState(placement.name);
  const [size, setSize] = useState<number>(placement.size ?? 48);
  const [isRenaming, setIsRenaming] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [, setIsResizing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const isSavingNameRef = useRef(false);
  const latestSizeRef = useRef<number>(placement.size ?? 48);
  const lastCommittedSizeRef = useRef<number>(placement.size ?? 48);

  useEffect(() => {
    setName(placement.name);
  }, [placement.name]);

  useEffect(() => {
    const currentPlacementSize = placement.size ?? 48;
    setSize(currentPlacementSize);
    latestSizeRef.current = currentPlacementSize;
    lastCommittedSizeRef.current = currentPlacementSize;
  }, [placement.size]);

  const handleSizeCommit = useCallback(
    async (targetSize?: number) => {
      const rawSize = targetSize ?? latestSizeRef.current;
      const clampedSize = Math.max(28, Math.min(96, Math.round(rawSize)));
      if (clampedSize === lastCommittedSizeRef.current) return;
      lastCommittedSizeRef.current = clampedSize;
      setIsResizing(true);
      try {
        if (onResize) {
          await onResize(placement.id, clampedSize);
        } else {
          await updateStickerPlacement(placement.id, { size: clampedSize });
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to resize');
        lastCommittedSizeRef.current = placement.size ?? 48;
        onPreviewResize?.(placement.size ?? 48);
      } finally {
        setIsResizing(false);
      }
    },
    [placement.id, placement.size, onResize, onPreviewResize],
  );

  const handleClose = useCallback(() => {
    const currentLatest = latestSizeRef.current;
    const clampedSize = Math.max(28, Math.min(96, Math.round(currentLatest)));
    const originalSize = placement.size ?? 48;
    if (
      clampedSize !== originalSize &&
      clampedSize !== lastCommittedSizeRef.current
    ) {
      handleSizeCommit(clampedSize);
    }
    onClose();
  }, [onClose, placement.size, handleSizeCommit]);

  // Flush on unmount if slider changed but wasn't committed
  useEffect(() => {
    return () => {
      const currentLatest = latestSizeRef.current;
      const clampedSize = Math.max(28, Math.min(96, Math.round(currentLatest)));
      const originalSize = placement.size ?? 48;
      if (
        clampedSize !== originalSize &&
        clampedSize !== lastCommittedSizeRef.current
      ) {
        lastCommittedSizeRef.current = clampedSize;
        if (onResize) {
          onResize(placement.id, clampedSize);
        } else {
          updateStickerPlacement(placement.id, { size: clampedSize });
        }
      }
    };
  }, [placement.id, placement.size, onResize]);

  // Outside click and Escape handlers
  useEffect(() => {
    let ignoreInitial = true;
    queueMicrotask(() => {
      ignoreInitial = false;
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };

    const handleClickOutside = (e: PointerEvent | MouseEvent) => {
      if (ignoreInitial) return;
      const target = e.target as Node | null;
      // If target is inside anchor element (the sticker), ignore so anchor toggles
      if (anchorEl && target && anchorEl.contains(target)) {
        return;
      }
      if (popoverRef.current && target && !popoverRef.current.contains(target)) {
        handleClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('pointerdown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('pointerdown', handleClickOutside);
    };
  }, [handleClose, anchorEl]);

  const handleRenameSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setName(placement.name);
      return;
    }
    if (trimmed.length > 24) {
      setError('Name must be 24 characters or less');
      return;
    }
    if (trimmed === placement.name || isSavingNameRef.current) {
      return;
    }

    isSavingNameRef.current = true;
    setError(null);
    setIsRenaming(true);
    try {
      await onRename(placement.id, trimmed);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to rename');
    } finally {
      setIsRenaming(false);
      isSavingNameRef.current = false;
    }
  };

  const handleSizeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newSize = Number(e.target.value);
    setSize(newSize);
    latestSizeRef.current = newSize;
    onPreviewResize?.(newSize);
  };

  const handleDeleteClick = async () => {
    setIsDeleting(true);
    try {
      await onDelete(placement.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete');
      setIsDeleting(false);
    }
  };

  // Calculate position with viewport clamping
  const popoverStyle: React.CSSProperties = React.useMemo(() => {
    if (!anchorRect) {
      return { top: '50%', left: '50%', transform: 'translate(-50%, -50%)' };
    }
    const popoverWidth = 240;
    const popoverHeight = 180;

    let left = anchorRect.left + anchorRect.width / 2 - popoverWidth / 2;
    let top = anchorRect.bottom + 8;

    const windowWidth = typeof window !== 'undefined' ? window.innerWidth : 1024;
    const windowHeight = typeof window !== 'undefined' ? window.innerHeight : 768;

    // Viewport bounds checking
    if (left < 10) left = 10;
    if (left + popoverWidth > windowWidth - 10) {
      left = windowWidth - popoverWidth - 10;
    }
    if (top + popoverHeight > windowHeight - 10) {
      top = Math.max(10, anchorRect.top - popoverHeight - 8);
    }

    return {
      position: 'fixed',
      left: `${left}px`,
      top: `${top}px`,
      width: `${popoverWidth}px`,
      zIndex: 100
    };
  }, [anchorRect]);

  const popoverContent = (
    <div
      ref={popoverRef}
      style={popoverStyle}
      role="dialog"
      aria-label={`Edit ${placement.name} sticker`}
      className="fixed z-50 pointer-events-auto bg-white rounded-xl shadow-2xl border border-slate-200 p-3.5 space-y-3 animate-in fade-in zoom-in-95 duration-100 select-none text-slate-900"
      onPointerDown={(e) => {
        e.stopPropagation();
        e.nativeEvent.stopImmediatePropagation();
      }}
      onMouseDown={(e) => {
        e.stopPropagation();
        e.nativeEvent.stopImmediatePropagation();
      }}
      onClick={(e) => {
        e.stopPropagation();
        e.nativeEvent.stopImmediatePropagation();
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
        <div className="flex items-center space-x-2 truncate">
          <span className="text-xl">{placement.emoji}</span>
          <span className="text-xs font-bold text-slate-800 truncate">
            {placement.name}
          </span>
        </div>
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close sticker menu"
          title="Close"
          className="p-1 rounded text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {error && (
        <div className="text-[11px] text-red-600 bg-red-50 p-1.5 rounded border border-red-100">
          {error}
        </div>
      )}

      {/* Rename form */}
      <form onSubmit={handleRenameSubmit} className="space-y-1.5">
        <label htmlFor="rename-sticker-input" className="sr-only">
          Rename Sticker
        </label>
        <div className="flex items-center space-x-1.5">
          <input
            id="rename-sticker-input"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => {
              if (name.trim() && name.trim() !== placement.name) {
                handleRenameSubmit();
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleRenameSubmit();
              }
            }}
            maxLength={24}
            placeholder="Name"
            aria-label="Rename Sticker"
            title="Rename Sticker"
            className="flex-1 text-xs p-1.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
          />
          <button
            type="submit"
            disabled={isRenaming}
            aria-label="Save name"
            title="Save name"
            className="p-1.5 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors disabled:opacity-50"
          >
            {isRenaming ? (
              <span className="w-3.5 h-3.5 block animate-spin rounded-full border-2 border-white border-t-transparent" />
            ) : (
              <Check className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </form>

      {/* Size slider with live preview & small/large dots */}
      <div className="flex items-center space-x-2 pt-1 border-t border-slate-100" title="Sticker size">
        <span className="w-2 h-2 rounded-full bg-slate-400 shrink-0" aria-hidden="true" />
        <input
          type="range"
          min={28}
          max={96}
          step={1}
          value={size}
          onChange={handleSizeChange}
          onPointerUp={() => handleSizeCommit(latestSizeRef.current)}
          onBlur={() => handleSizeCommit(latestSizeRef.current)}
          onKeyUp={(e) => {
            if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].includes(e.key)) {
              handleSizeCommit(latestSizeRef.current);
            }
          }}
          aria-label="Sticker size"
          title={`Size: ${size}px`}
          className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600 focus:outline-hidden"
        />
        <span className="w-3.5 h-3.5 rounded-full bg-slate-400 shrink-0" aria-hidden="true" />
      </div>

      {/* Footer / Delete action */}
      <div className="pt-1 border-t border-slate-100 flex justify-end">
        <button
          type="button"
          onClick={handleDeleteClick}
          disabled={isDeleting}
          aria-label="Remove"
          title="Remove"
          className="p-1.5 rounded-lg text-red-500 hover:text-red-700 hover:bg-red-50 transition-colors disabled:opacity-50"
        >
          {isDeleting ? (
            <span className="w-3.5 h-3.5 block animate-spin rounded-full border-2 border-red-500 border-t-transparent" />
          ) : (
            <Trash2 className="w-3.5 h-3.5" />
          )}
        </button>
      </div>
    </div>
  );

  return typeof document !== 'undefined'
    ? createPortal(popoverContent, document.body)
    : popoverContent;
};
