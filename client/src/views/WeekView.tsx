import React from 'react';
import {
  CalendarEvent,
  ConnectedCalendar,
  Sticker,
  StickerPlacement
} from '@quality-time/shared';
import {
  getWeekDays,
  getEventsForDate,
  formatEventTimeRange
} from '../utils/dateUtils';
import { Clock, MapPin } from 'lucide-react';
import { StickerPlacementItem } from '../components/StickerPlacementItem';

interface WeekViewProps {
  currentDate: Date;
  events: CalendarEvent[];
  calendars: ConnectedCalendar[];
  placements: StickerPlacement[];
  selectedSticker: Sticker | null;
  onSelectEvent: (event: CalendarEvent) => void;
  onSelectDate?: (date: Date) => void;
  onPlaceSticker?: (dateString: string, x?: number, y?: number) => void;
  onMoveSticker: (id: string, updates: { date: string; x?: number; y?: number }) => void;
  onRenameSticker: (id: string, newName: string) => Promise<void>;
  onDeletePlacement: (id: string) => Promise<void>;
  onResizeSticker?: (id: string, size: number) => Promise<void>;
  onTrashStateChange?: (visible: boolean, isHovered: boolean) => void;
}

export const WeekView: React.FC<WeekViewProps> = ({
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
  const weekDays = getWeekDays(currentDate);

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

  const calendarMap = React.useMemo(() => {
    const map = new Map<string, ConnectedCalendar>();
    calendars.forEach((c) => map.set(c.id, c));
    return map;
  }, [calendars]);

  return (
    <div className="flex-1 flex flex-col bg-white overflow-hidden select-none">
      {/* 7-column header (Date headers only - placed stickers removed per spec) */}
      <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50/70 py-2.5 text-center">
        {weekDays.map((day) => (
          <div
            key={day.dateString}
            onClick={() => onSelectDate?.(day.date)}
            className="flex flex-col items-center cursor-pointer group py-1 rounded-lg transition-colors"
          >
            <span className="text-xs uppercase font-medium text-slate-500 tracking-wider">
              {day.dayName}
            </span>
            <span
              className={`mt-1 text-sm font-semibold inline-flex items-center justify-center w-7 h-7 rounded-full transition-colors ${
                day.isToday
                  ? 'bg-indigo-600 text-white font-bold shadow-xs'
                  : 'text-slate-800 group-hover:bg-slate-200/60'
              }`}
            >
              {day.dayNumber}
            </span>
          </div>
        ))}
      </div>

      {/* Week Columns with Day Schedules */}
      <div className="flex-1 overflow-y-auto grid grid-cols-7 divide-x divide-slate-200 bg-slate-100/40">
        {weekDays.map((day) => {
          const dayEvents = getEventsForDate(events, day.date);
          const dayPlacements = placementsByDate.get(day.dateString) || [];

          const handleColumnClick = (e: React.MouseEvent<HTMLDivElement>) => {
            if (selectedSticker && onPlaceSticker) {
              const rect = e.currentTarget.getBoundingClientRect();
              const xPercent = Math.max(
                0,
                Math.min(100, Math.round(((e.clientX - rect.left) / rect.width) * 100))
              );
              const yPercent = Math.max(
                0,
                Math.min(100, Math.round(((e.clientY - rect.top) / rect.height) * 100))
              );
              onPlaceSticker(day.dateString, xPercent, yPercent);
            }
          };

          return (
            <div
              key={day.dateString}
              data-date={day.dateString}
              onClick={handleColumnClick}
              className={`min-h-[400px] p-2 flex flex-col space-y-2 relative transition-colors ${
                selectedSticker ? 'cursor-crosshair hover:bg-amber-50/40' : ''
              } ${day.isToday ? 'bg-indigo-50/20' : 'bg-white'}`}
            >
              {/* Overlay wrapper for placed stickers inside day column */}
              <div
                className="absolute inset-0 z-20 pointer-events-none overflow-hidden"
                aria-label={`Stickers for ${day.dateString}`}
              >
                {dayPlacements.map((plc) => (
                  <StickerPlacementItem
                    key={plc.id}
                    placement={plc}
                    viewType="week"
                    onMoveSticker={onMoveSticker}
                    onRenameSticker={onRenameSticker}
                    onDeletePlacement={onDeletePlacement}
                    onResizeSticker={onResizeSticker}
                    onTrashStateChange={onTrashStateChange}
                  />
                ))}
              </div>

              {/* Event Cards inside Day Column */}
              {dayEvents.length === 0 ? (
                <div className="h-28 flex items-center justify-center text-xs text-slate-300 italic">
                  No events
                </div>
              ) : (
                dayEvents.map((evt) => {
                  const calendar = calendarMap.get(evt.calendarId);
                  const color = evt.color || calendar?.color || '#3B82F6';

                  return (
                    <button
                      key={evt.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectEvent(evt);
                      }}
                      className="w-full text-left p-2 rounded-xl text-xs bg-white border shadow-xs hover:shadow-md hover:scale-[1.01] transition-all focus-visible:ring-2 focus-visible:ring-indigo-500 relative z-10"
                      style={{
                        borderLeftWidth: '4px',
                        borderLeftColor: color
                      }}
                    >
                      {/* Time pill */}
                      <div
                        className="flex items-center space-x-1 font-semibold text-[11px] mb-1"
                        style={{ color }}
                      >
                        <Clock className="w-3 h-3 shrink-0" />
                        <span>{formatEventTimeRange(evt.start, evt.end, evt.allDay)}</span>
                      </div>

                      {/* Event Title */}
                      <p className="font-bold text-slate-900 leading-snug line-clamp-2">
                        {evt.title}
                      </p>

                      {/* Calendar tag */}
                      <div className="mt-1.5 flex items-center space-x-1.5">
                        <span
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: color }}
                        />
                        <span className="text-[10px] text-slate-500 truncate">
                          {calendar?.title || 'Calendar'}
                        </span>
                      </div>

                      {/* Location if present */}
                      {evt.location && (
                        <div className="mt-1 flex items-center space-x-1 text-[10px] text-slate-400 truncate">
                          <MapPin className="w-3 h-3 shrink-0" />
                          <span className="truncate">{evt.location}</span>
                        </div>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
