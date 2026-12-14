import React, { useState, useEffect, useRef } from 'react';
import { StickerPlacement } from '@quality-time/shared';
import { X, Trash2, Check } from 'lucide-react';

interface StickerPopoverProps {
  placement: StickerPlacement;
  anchorRect: DOMRect | null;
  onRename: (id: string, newName: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onClose: () => void;
}

export const StickerPopover: React.FC<StickerPopoverProps> = ({
  placement,
  anchorRect,
  onRename,
  onDelete,
  onClose
}) => {
  const [name, setName] = useState(placement.name);
  const [isRenaming, setIsRenaming] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  // Close on Escape or click outside
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('pointerdown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('pointerdown', handleClickOutside);
    };
  }, [onClose]);

  const handleRenameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Name cannot be empty');
      return;
    }
    if (trimmed.length > 24) {
      setError('Name must be 24 characters or less');
      return;
    }
    setError(null);
    setIsRenaming(true);
    try {
      await onRename(placement.id, trimmed);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to rename');
    } finally {
      setIsRenaming(false);
    }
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
    const popoverHeight = 160;

    let left = anchorRect.left + anchorRect.width / 2 - popoverWidth / 2;
    let top = anchorRect.bottom + 8;

    // Viewport bounds checking
    if (left < 10) left = 10;
    if (left + popoverWidth > window.innerWidth - 10) {
      left = window.innerWidth - popoverWidth - 10;
    }
    if (top + popoverHeight > window.innerHeight - 10) {
      top = anchorRect.top - popoverHeight - 8;
    }

    return {
      position: 'fixed',
      left: `${left}px`,
      top: `${top}px`,
      width: `${popoverWidth}px`,
      zIndex: 100
    };
  }, [anchorRect]);

  return (
    <div
      ref={popoverRef}
      style={popoverStyle}
      role="dialog"
      aria-label={`Edit ${placement.name} sticker`}
      className="bg-white rounded-xl shadow-2xl border border-slate-200 p-3.5 space-y-3 animate-in fade-in zoom-in-95 duration-100 select-none text-slate-900"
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
          onClick={onClose}
          aria-label="Close sticker menu"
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
      <form onSubmit={handleRenameSubmit} className="space-y-2">
        <label
          htmlFor="rename-sticker-input"
          className="block text-[10px] font-bold uppercase text-slate-400 tracking-wider"
        >
          Rename Sticker
        </label>
        <div className="flex items-center space-x-1.5">
          <input
            id="rename-sticker-input"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={24}
            className="flex-1 text-xs p-1.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
          />
          <button
            type="submit"
            disabled={isRenaming}
            aria-label="Save name"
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

      {/* Delete button */}
      <div className="pt-1 border-t border-slate-100 flex justify-end">
        <button
          type="button"
          onClick={handleDeleteClick}
          disabled={isDeleting}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-600 hover:text-red-700 hover:bg-red-50 px-2 py-1 rounded-md transition-colors disabled:opacity-50"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>{isDeleting ? 'Removing...' : 'Remove'}</span>
        </button>
      </div>
    </div>
  );
};
