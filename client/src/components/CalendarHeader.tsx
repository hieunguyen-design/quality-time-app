import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Menu,
  Smile
} from 'lucide-react';
import { formatMonthYear, formatWeekRange, isTodayDate } from '../utils/dateUtils';
import { Sticker } from '@quality-time/shared';

export type CalendarViewType = 'month' | 'week';

interface CalendarHeaderProps {
  currentDate: Date;
  view: CalendarViewType;
  onViewChange: (view: CalendarViewType) => void;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
  onToggleSidebar: () => void;
  isSidebarOpen: boolean;
  onRefreshSync: () => void;
  isSyncing: boolean;
  onToggleStickers: () => void;
  isStickersOpen: boolean;
  selectedSticker: Sticker | null;
  stickerCount: number;
}

export const CalendarHeader: React.FC<CalendarHeaderProps> = ({
  currentDate,
  view,
  onViewChange,
  onPrev,
  onNext,
  onToday,
  onToggleSidebar,
  isSidebarOpen,
  onRefreshSync,
  isSyncing,
  onToggleStickers,
  isStickersOpen,
  selectedSticker,
  stickerCount
}) => {
  const isCurrentDayToday = isTodayDate(currentDate);

  const displayTitle =
    view === 'month'
      ? formatMonthYear(currentDate)
      : formatWeekRange(currentDate);

  return (
    <header className="border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {/* Left side: Mobile sidebar toggle, Navigation (Prev, Today, Next) & Title */}
        <div className="flex items-center space-x-2 sm:space-x-3">
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label={isSidebarOpen ? 'Hide calendar filters' : 'Show calendar filters'}
            className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg focus-visible:ring-2 focus-visible:ring-indigo-500 transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="flex items-center space-x-1">
            <button
              type="button"
              onClick={onToday}
              className={`px-3 py-1.5 text-sm font-medium rounded-lg border transition-colors focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                isCurrentDayToday
                  ? 'bg-slate-100 text-slate-700 border-slate-300'
                  : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-50'
              }`}
            >
              Today
            </button>

            <button
              type="button"
              onClick={onPrev}
              aria-label={view === 'month' ? 'Previous month' : 'Previous week'}
              className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg border border-slate-300 focus-visible:ring-2 focus-visible:ring-indigo-500 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onNext}
              aria-label={view === 'month' ? 'Next month' : 'Next week'}
              className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg border border-slate-300 focus-visible:ring-2 focus-visible:ring-indigo-500 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight pl-2">
            {displayTitle}
          </h2>
        </div>

        {/* Right side: Stickers toggle, Sync status & View switcher (Month/Week) */}
        <div className="flex items-center justify-between sm:justify-end space-x-2 sm:space-x-3">
          {/* Stickers Tray toggle */}
          <button
            type="button"
            onClick={onToggleStickers}
            aria-label="Toggle stickers tray"
            aria-expanded={isStickersOpen}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all focus-visible:ring-2 focus-visible:ring-amber-500 ${
              isStickersOpen || selectedSticker
                ? 'bg-amber-50 border-amber-300 text-amber-800 shadow-2xs'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Smile className="w-4 h-4 text-amber-500" />
            <span>Stickers</span>
            {selectedSticker ? (
              <span className="text-xs">{selectedSticker.emoji}</span>
            ) : (
              <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded-full">
                {stickerCount}
              </span>
            )}
          </button>

          {/* Sync button */}
          <button
            type="button"
            onClick={onRefreshSync}
            disabled={isSyncing}
            aria-label="Refresh and sync calendars"
            title="Sync with Google Calendars"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg focus-visible:ring-2 focus-visible:ring-indigo-500 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin text-indigo-600' : ''}`} />
            <span className="hidden md:inline">{isSyncing ? 'Syncing...' : 'Sync'}</span>
          </button>

          {/* View toggle (Month | Week) */}
          <div
            role="group"
            aria-label="Calendar view selector"
            className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-100"
          >
            <button
              type="button"
              onClick={() => onViewChange('month')}
              aria-pressed={view === 'month'}
              className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-all focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                view === 'month'
                  ? 'bg-white text-indigo-700 shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Month
            </button>
            <button
              type="button"
              onClick={() => onViewChange('week')}
              aria-pressed={view === 'week'}
              className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-all focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                view === 'week'
                  ? 'bg-white text-indigo-700 shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Week
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
