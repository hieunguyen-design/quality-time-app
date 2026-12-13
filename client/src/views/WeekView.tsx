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

interface WeekViewProps {
  currentDate: Date;
  events: CalendarEvent[];
  calendars: ConnectedCalendar[];
  placements: StickerPlacement[];
  selectedSticker: Sticker | null;
  onSelectEvent: (event: CalendarEvent) => void;
  onSelectDate?: (date: Date) => void;
  onPlaceSticker?: (dateString: string) => void;
}

export const WeekView: React.FC<WeekViewProps> = ({
  currentDate,
  events,
  calendars,
  placements,
  selectedSticker,
  onSelectEvent,
  onSelectDate,
  onPlaceSticker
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
      {/* 7-column header */}
      <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50/70 py-2.5 text-center">
        {weekDays.map((day) => {
          const dayPlacements = placementsByDate.get(day.dateString) || [];

          const handleHeaderClick = () => {
            if (selectedSticker && onPlaceSticker) {
              onPlaceSticker(day.dateString);
            } else {
              onSelectDate?.(day.date);
            }
          };

          return (
            <div
              key={day.dateString}
              onClick={handleHeaderClick}
              className={`flex flex-col items-center cursor-pointer group py-1 rounded-lg transition-colors ${
                selectedSticker ? 'hover:bg-amber-100/60 ring-1 ring-inset ring-amber-300' : ''
              }`}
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

              {/* Placements under day header */}
              {dayPlacements.length > 0 && (
                <div className="flex flex-wrap items-center justify-center gap-0.5 mt-1 max-w-[90%]">
                  {dayPlacements.map((plc) => (
                    <span
                      key={plc.id}
                      role="img"
                      aria-label={`${plc.name} sticker`}
                      title={plc.name}
                      className="text-base leading-none inline-block hover:scale-125 transition-transform"
                    >
                      {plc.emoji}
                    </span>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Week Columns with Day Schedules */}
      <div className="flex-1 overflow-y-auto grid grid-cols-7 divide-x divide-slate-200 bg-slate-100/40">
        {weekDays.map((day) => {
          const dayEvents = getEventsForDate(events, day.date);

          const handleColumnClick = () => {
            if (selectedSticker && onPlaceSticker) {
              onPlaceSticker(day.dateString);
            }
          };

          return (
            <div
              key={day.dateString}
              onClick={handleColumnClick}
              className={`min-h-[400px] p-2 flex flex-col space-y-2 transition-colors ${
                selectedSticker
                  ? 'cursor-pointer hover:bg-amber-50/40'
                  : ''
              } ${day.isToday ? 'bg-indigo-50/20' : 'bg-white'}`}
            >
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
                      className="w-full text-left p-2 rounded-xl text-xs bg-white border shadow-xs hover:shadow-md hover:scale-[1.01] transition-all focus-visible:ring-2 focus-visible:ring-indigo-500"
                      style={{
                        borderLeftWidth: '4px',
                        borderLeftColor: color
                      }}
                    >
                      {/* Time pill */}
                      <div className="flex items-center space-x-1 font-semibold text-[11px] mb-1" style={{ color }}>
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
