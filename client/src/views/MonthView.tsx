import React from 'react';
import {
  CalendarEvent,
  ConnectedCalendar,
  Sticker,
  StickerPlacement
} from '@quality-time/shared';
import {
  getCalendarDaysForMonth,
  getEventsForDate,
  formatTime
} from '../utils/dateUtils';
import { StickerPlacementItem } from '../components/StickerPlacementItem';

interface MonthViewProps {
  currentDate: Date;
  events: CalendarEvent[];
  calendars: ConnectedCalendar[];
  placements: StickerPlacement[];
  selectedSticker: Sticker | null;
  onSelectEvent: (event: CalendarEvent) => void;
  onSelectDate?: (date: Date) => void;
  onPlaceSticker?: (dateString: string) => void;
  onMoveSticker: (id: string, updates: { date: string; x?: number; y?: number }) => void;
  onRenameSticker: (id: string, newName: string) => Promise<void>;
  onDeletePlacement: (id: string) => Promise<void>;
  onResizeSticker?: (id: string, size: number) => Promise<void>;
  onTrashStateChange?: (visible: boolean, isHovered: boolean) => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const MonthView: React.FC<MonthViewProps> = ({
  currentDate,
  events,
  calendars,
  placements,
  selectedSticker,
  onSelectEvent,
  onSelectDate,
  onPlaceSticker,
  onMoveSticker,
  onRenameSticker,
  onDeletePlacement,
  onResizeSticker,
  onTrashStateChange
}) => {
  const days = getCalendarDaysForMonth(currentDate);

  // Group placements by date YYYY-MM-DD
  const placementsByDate = React.useMemo(() => {
    const map = new Map<string, StickerPlacement[]>();
    placements.forEach((p) => {
      const list = map.get(p.date) || [];
      list.push(p);
      map.set(p.date, list);
    });
    return map;
  }, [placements]);

  // Map calendar ID to color for quick lookups
  const calendarColorMap = React.useMemo(() => {
    const map = new Map<string, string>();
    calendars.forEach((cal) => map.set(cal.id, cal.color));
    return map;
  }, [calendars]);

  return (
    <div className="flex-1 flex flex-col bg-white overflow-hidden select-none">
      {/* Weekday column headers */}
      <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600 text-center py-2.5">
        {WEEKDAYS.map((day) => (
          <div key={day} className="tracking-wider uppercase">
            {day}
          </div>
        ))}
      </div>

      {/* Days grid */}
      <div className="flex-1 grid grid-cols-7 auto-rows-fr bg-slate-200 gap-px border-b border-slate-200">
        {days.map((day) => {
          const dayEvents = getEventsForDate(events, day.date);
          const dayPlacements = placementsByDate.get(day.dateString) || [];
          const maxVisibleEvents = 3;
          const visibleEvents = dayEvents.slice(0, maxVisibleEvents);
          const hiddenCount = dayEvents.length - maxVisibleEvents;

          const handleCellClick = () => {
            if (selectedSticker && onPlaceSticker) {
              onPlaceSticker(day.dateString);
            } else {
              onSelectDate?.(day.date);
            }
          };

          return (
            <div
              key={day.dateString}
              data-date={day.dateString}
              onClick={handleCellClick}
              tabIndex={0}
              role="gridcell"
              aria-label={`${day.dateString}${
                dayPlacements.length > 0 ? `, ${dayPlacements.length} stickers` : ''
              }${dayEvents.length > 0 ? `, ${dayEvents.length} events` : ''}`}
              className={`min-h-[105px] sm:min-h-[120px] p-1.5 sm:p-2 flex flex-col justify-between transition-colors focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-hidden relative ${
                selectedSticker
                  ? 'cursor-pointer hover:bg-amber-50/60 ring-1 ring-inset ring-amber-200/60'
                  : ''
              } ${
                day.isCurrentMonth
                  ? 'bg-white hover:bg-slate-50/80'
                  : 'bg-slate-50/50 text-slate-400 hover:bg-slate-100/60'
              }`}
            >
              {/* Day header (Number + Today pill) */}
              <div className="flex items-center justify-between mb-1">
                <span
                  className={`text-xs font-semibold inline-flex items-center justify-center w-6 h-6 rounded-full ${
                    day.isToday
                      ? 'bg-indigo-600 text-white shadow-xs font-bold'
                      : day.isCurrentMonth
                        ? 'text-slate-800'
                        : 'text-slate-400'
                  }`}
                >
                  {day.dayNumber}
                </span>

                {dayEvents.length > 0 && (
                  <span className="text-[10px] text-slate-400 hidden sm:inline">
                    {dayEvents.length}
                  </span>
                )}
              </div>

              {/* Event list */}
              <div className="flex-1 space-y-1 overflow-hidden min-h-[30px]">
                {visibleEvents.map((evt) => {
                  const evtColor =
                    evt.color || calendarColorMap.get(evt.calendarId) || '#3B82F6';
                  const startTime = !evt.allDay ? formatTime(evt.start) : null;

                  return (
                    <button
                      key={evt.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectEvent(evt);
                      }}
                      title={`${evt.title} (${startTime || 'All day'})`}
                      className="w-full text-left px-1.5 py-0.5 rounded text-[11px] leading-tight font-medium truncate flex items-center space-x-1 hover:brightness-95 transition-all shadow-2xs focus-visible:ring-2 focus-visible:ring-indigo-500"
                      style={{
                        backgroundColor: `${evtColor}18`,
                        borderLeft: `3px solid ${evtColor}`,
                        color: evtColor
                      }}
                    >
                      {startTime && (
                        <span className="font-semibold shrink-0 text-[10px] opacity-85">
                          {startTime}
                        </span>
                      )}
                      <span className="truncate text-slate-800">{evt.title}</span>
                    </button>
                  );
                })}

                {hiddenCount > 0 && (
                  <div className="text-[10px] font-semibold text-slate-500 pl-1 pt-0.5">
                    +{hiddenCount} more
                  </div>
                )}
              </div>

              {/* Pinned bottom flex-wrap row for compact stickers (never covers events) */}
              {dayPlacements.length > 0 && (
                <div
                  className="mt-1 pt-1 border-t border-slate-100/80 flex flex-wrap items-center gap-1 pointer-events-none"
                  aria-label="Placed stickers"
                >
                  {dayPlacements.map((plc) => (
                    <StickerPlacementItem
                      key={plc.id}
                      placement={plc}
                      viewType="month"
                      onMoveSticker={onMoveSticker}
                      onRenameSticker={onRenameSticker}
                      onDeletePlacement={onDeletePlacement}
                      onResizeSticker={onResizeSticker}
                      onTrashStateChange={onTrashStateChange}
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
