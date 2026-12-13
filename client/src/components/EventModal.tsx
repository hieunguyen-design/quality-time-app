import React, { useEffect } from 'react';
import {
  X,
  Clock,
  MapPin,
  FileText,
  Calendar as CalendarIcon,
  ShieldAlert,
  ShieldCheck
} from 'lucide-react';
import {
  CalendarEvent,
  ConnectedCalendar,
  FamilyMemberDetail
} from '@quality-time/shared';
import { formatEventTimeRange } from '../utils/dateUtils';

interface EventModalProps {
  event: CalendarEvent | null;
  calendars: ConnectedCalendar[];
  members: FamilyMemberDetail[];
  onClose: () => void;
}

export const EventModal: React.FC<EventModalProps> = ({
  event,
  calendars,
  members,
  onClose
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!event) return null;

  const calendar = calendars.find((c) => c.id === event.calendarId);
  const member = calendar
    ? members.find((m) => m.userId === calendar.ownerUserId)
    : null;

  const formattedDate = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  }).format(new Date(event.start));

  const timeRange = formatEventTimeRange(event.start, event.end, event.allDay);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Color Banner */}
        <div
          className="h-3 w-full"
          style={{ backgroundColor: event.color || calendar?.color || '#4F46E5' }}
        />

        <div className="p-5 sm:p-6 space-y-5">
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <h3
              id="event-modal-title"
              className="text-xl font-bold text-slate-900 leading-snug tracking-tight"
            >
              {event.title}
            </h3>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Details list */}
          <div className="space-y-3.5 text-sm">
            {/* Date & Time */}
            <div className="flex items-start space-x-3 text-slate-700">
              <Clock className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-slate-900">{formattedDate}</p>
                <p className="text-xs text-slate-500 mt-0.5">{timeRange}</p>
              </div>
            </div>

            {/* Calendar & Owner */}
            <div className="flex items-start space-x-3 text-slate-700">
              <CalendarIcon className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
              <div>
                <div className="flex items-center space-x-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full inline-block"
                    style={{ backgroundColor: calendar?.color || '#4F46E5' }}
                  />
                  <span className="font-medium text-slate-900">
                    {calendar?.title || 'Shared Calendar'}
                  </span>
                </div>
                {member && (
                  <p className="text-xs text-slate-500 mt-0.5">
                    Member: {member.user.displayName}
                  </p>
                )}
              </div>
            </div>

            {/* Location */}
            {event.location && (
              <div className="flex items-start space-x-3 text-slate-700">
                <MapPin className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                <span className="text-slate-800">{event.location}</span>
              </div>
            )}

            {/* Description */}
            {event.description && (
              <div className="flex items-start space-x-3 text-slate-700">
                <FileText className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                <div className="text-xs text-slate-600 bg-slate-50 rounded-lg p-2.5 border border-slate-100 w-full leading-relaxed">
                  {event.description}
                </div>
              </div>
            )}

            {/* Permission status tag */}
            <div className="flex items-center space-x-2 pt-2 border-t border-slate-100 text-xs">
              {calendar?.accessLevel === 'write' ? (
                <>
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span className="text-slate-600">
                    You have write access to edit this calendar.
                  </span>
                </>
              ) : (
                <>
                  <ShieldAlert className="w-4 h-4 text-amber-600" />
                  <span className="text-slate-500">
                    Read-only Google Calendar (edits disabled).
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Action buttons */}
          <div className="pt-2 flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
