import React, { useState } from 'react';
import { Sticker } from '@quality-time/shared';
import {
  Smile,
  Plus,
  Trash2,
  X,
  AlertCircle,
  CheckCircle2,
  Sparkles
} from 'lucide-react';

interface StickerPanelProps {
  stickers: Sticker[];
  selectedSticker: Sticker | null;
  onSelectSticker: (sticker: Sticker | null) => void;
  onCreateSticker: (emoji: string, name: string) => Promise<void>;
  onDeleteSticker: (stickerId: string) => Promise<void>;
  isOpen: boolean;
  onClose: () => void;
}

const PRESET_EMOJIS = ['🍕', '⚽', '🧹', '🎂', '🩺', '🚗', '✈️', '🎒', '🎬', '🌟', '🏊', '🐶'];

export const StickerPanel: React.FC<StickerPanelProps> = ({
  stickers,
  selectedSticker,
  onSelectSticker,
  onCreateSticker,
  onDeleteSticker,
  isOpen,
  onClose
}) => {
  const [emoji, setEmoji] = useState('🍕');
  const [name, setName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmoji = emoji.trim();
    const trimmedName = name.trim();

    if (!trimmedEmoji) {
      setError('Please choose or enter an emoji');
      return;
    }
    if (!trimmedName) {
      setError('Please enter a short name (1-24 characters)');
      return;
    }
    if (trimmedName.length > 24) {
      setError('Sticker name must be 24 characters or less');
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      await onCreateSticker(trimmedEmoji, trimmedName);
      setName('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create sticker');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (e: React.MouseEvent, stickerId: string) => {
    e.stopPropagation();
    if (selectedSticker?.id === stickerId) {
      onSelectSticker(null);
    }
    try {
      await onDeleteSticker(stickerId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete sticker');
    }
  };

  if (!isOpen) return null;

  return (
    <aside
      aria-label="Emoji Stickers Panel"
      className="w-80 border-l border-slate-200 bg-white flex flex-col h-full shadow-lg z-30 transition-all"
    >
      {/* Header */}
      <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
            <Smile className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 text-sm tracking-tight flex items-center gap-1.5">
              <span>Stickers</span>
              <span className="text-xs bg-slate-200 text-slate-700 px-1.5 py-0.2 rounded-full font-semibold">
                {stickers.length}
              </span>
            </h3>
            <p className="text-[11px] text-slate-500">Click a sticker to place on dates</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close stickers panel"
          className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Active selection banner */}
      {selectedSticker && (
        <div className="bg-amber-50 border-b border-amber-200 px-3.5 py-2.5 flex items-center justify-between text-xs text-amber-900">
          <div className="flex items-center space-x-2 truncate">
            <span className="text-lg">{selectedSticker.emoji}</span>
            <span className="font-semibold truncate">
              {selectedSticker.name} (Ready to place)
            </span>
          </div>
          <button
            type="button"
            onClick={() => onSelectSticker(null)}
            className="text-amber-700 hover:text-amber-900 underline font-medium text-[11px] shrink-0 ml-2"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Stickers list */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
          Saved Stickers
        </span>

        {stickers.length === 0 ? (
          <div className="text-center py-8 px-4 bg-slate-50 rounded-xl border border-dashed border-slate-200">
            <Sparkles className="w-8 h-8 text-amber-400 mx-auto mb-2 opacity-75" />
            <p className="text-xs font-semibold text-slate-700">No stickers yet</p>
            <p className="text-[11px] text-slate-400 mt-1">
              Use the form below to create your family's first emoji sticker!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2">
            {stickers.map((stk) => {
              const isSelected = selectedSticker?.id === stk.id;

              return (
                <div
                  key={stk.id}
                  onClick={() => onSelectSticker(isSelected ? null : stk)}
                  tabIndex={0}
                  role="button"
                  aria-pressed={isSelected}
                  aria-label={`${stk.name} sticker`}
                  className={`flex items-center justify-between p-2.5 rounded-xl border transition-all cursor-pointer select-none group focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:outline-hidden ${
                    isSelected
                      ? 'bg-amber-50/80 border-amber-400 ring-2 ring-amber-300 shadow-xs'
                      : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center space-x-3 min-w-0">
                    <span className="text-2xl shrink-0 group-hover:scale-110 transition-transform">
                      {stk.emoji}
                    </span>
                    <span className="text-xs font-semibold text-slate-800 truncate">
                      {stk.name}
                    </span>
                  </div>

                  <div className="flex items-center space-x-1.5 shrink-0">
                    {isSelected && (
                      <span className="text-[10px] font-bold bg-amber-200 text-amber-800 px-1.5 py-0.5 rounded-md flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        Selected
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={(e) => handleDelete(e, stk.id)}
                      aria-label={`Delete ${stk.name} sticker`}
                      title="Delete sticker"
                      className="p-1 text-slate-300 hover:text-red-600 rounded hover:bg-red-50 transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create Sticker Form */}
      <div className="p-4 border-t border-slate-200 bg-slate-50/70">
        <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 flex items-center gap-1.5">
          <Plus className="w-3.5 h-3.5" />
          <span>New Sticker</span>
        </h4>

        {error && (
          <div className="mb-3 p-2 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-start space-x-1.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-500" />
            <span className="leading-tight">{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          {/* Quick preset emojis */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Select Emoji
            </label>
            <div className="flex flex-wrap gap-1 mb-2">
              {PRESET_EMOJIS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setEmoji(preset)}
                  className={`w-7 h-7 rounded-lg text-base flex items-center justify-center transition-all ${
                    emoji === preset
                      ? 'bg-amber-100 border border-amber-400 scale-110 shadow-xs'
                      : 'hover:bg-slate-200 border border-transparent'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>

            {/* Custom Emoji / Native Input */}
            <div className="flex items-center space-x-2">
              <input
                type="text"
                value={emoji}
                onChange={(e) => setEmoji(e.target.value)}
                maxLength={4}
                aria-label="Emoji character"
                className="w-14 text-center text-xl p-1.5 rounded-lg border border-slate-300 bg-white focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
              />
              <span className="text-[11px] text-slate-400">or type any emoji</span>
            </div>
          </div>

          {/* Sticker Name */}
          <div>
            <label
              htmlFor="sticker-name-input"
              className="block text-[11px] font-semibold text-slate-500 mb-1"
            >
              Sticker Name (1-24 chars)
            </label>
            <input
              id="sticker-name-input"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Pizza Night, Chores"
              maxLength={24}
              className="w-full text-xs p-2 rounded-lg border border-slate-300 bg-white focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2 px-3 text-xs font-semibold rounded-lg bg-amber-500 hover:bg-amber-600 text-white shadow-xs transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isSubmitting ? 'Adding...' : 'Add Sticker'}</span>
          </button>
        </form>
      </div>
    </aside>
  );
};
