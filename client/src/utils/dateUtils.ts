import { CalendarEvent } from '@quality-time/shared';

export interface CalendarDay {
  date: Date;
  dateString: string; // YYYY-MM-DD
  dayNumber: number;
  isCurrentMonth: boolean;
  isToday: boolean;
}

export interface WeekDay {
  date: Date;
  dateString: string; // YYYY-MM-DD
  dayNumber: number;
  dayName: string; // 'Sun', 'Mon', etc.
  isToday: boolean;
}

/** Formats a Date object to YYYY-MM-DD in local time */
export function toLocalDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Checks whether two dates refer to the exact same calendar day */
export function isSameDay(d1: Date, d2: Date): boolean {
  return (
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate()
  );
}

/** Checks if a given date is today */
export function isTodayDate(date: Date): boolean {
  return isSameDay(date, new Date());
}

/** Returns the start of the week (Sunday, 00:00:00) containing the provided date */
export function getStartOfWeek(date: Date): Date {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  const dayOfWeek = result.getDay(); // 0 is Sunday
  result.setDate(result.getDate() - dayOfWeek);
  return result;
}

/** Adds or subtracts months, safely handling month boundaries */
export function addMonths(date: Date, months: number): Date {
  const result = new Date(date);
  const originalDay = result.getDate();
  result.setMonth(result.getMonth() + months);
  // If the new month has fewer days, clamp to the last day of the new month
  if (result.getDate() < originalDay) {
    result.setDate(0);
  }
  return result;
}

/** Adds or subtracts weeks */
export function addWeeks(date: Date, weeks: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + weeks * 7);
  return result;
}

/** Computes the 35 or 42 grid cells for the month view (Sunday to Saturday) */
export function getCalendarDaysForMonth(currentDate: Date): CalendarDay[] {
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const firstDayOfMonth = new Date(year, month, 1);
  const lastDayOfMonth = new Date(year, month + 1, 0);
  const totalDaysInMonth = lastDayOfMonth.getDate();

  const startDayOfWeek = firstDayOfMonth.getDay(); // 0 (Sun) to 6 (Sat)
  const days: CalendarDay[] = [];

  // Previous month trailing days
  if (startDayOfWeek > 0) {
    const prevMonthLastDay = new Date(year, month, 0).getDate();
    for (let i = startDayOfWeek - 1; i >= 0; i--) {
      const prevDate = new Date(year, month - 1, prevMonthLastDay - i);
      days.push({
        date: prevDate,
        dateString: toLocalDateString(prevDate),
        dayNumber: prevDate.getDate(),
        isCurrentMonth: false,
        isToday: isTodayDate(prevDate)
      });
    }
  }

  // Current month days
  for (let day = 1; day <= totalDaysInMonth; day++) {
    const current = new Date(year, month, day);
    days.push({
      date: current,
      dateString: toLocalDateString(current),
      dayNumber: day,
      isCurrentMonth: true,
      isToday: isTodayDate(current)
    });
  }

  // Next month leading days (fill remaining cells so rows are complete 7-day rows)
  const totalSlotsNeeded = Math.ceil(days.length / 7) * 7;
  const daysToAppend = totalSlotsNeeded - days.length;
  for (let i = 1; i <= daysToAppend; i++) {
    const nextDate = new Date(year, month + 1, i);
    days.push({
      date: nextDate,
      dateString: toLocalDateString(nextDate),
      dayNumber: i,
      isCurrentMonth: false,
      isToday: isTodayDate(nextDate)
    });
  }

  return days;
}

/** Computes the 7 days for the Week view */
export function getWeekDays(currentDate: Date): WeekDay[] {
  const startOfWeek = getStartOfWeek(currentDate);
  const weekDays: WeekDay[] = [];
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  for (let i = 0; i < 7; i++) {
    const date = new Date(startOfWeek);
    date.setDate(date.getDate() + i);
    weekDays.push({
      date,
      dateString: toLocalDateString(date),
      dayNumber: date.getDate(),
      dayName: dayNames[i],
      isToday: isTodayDate(date)
    });
  }

  return weekDays;
}

/** Formats "December 2026" using Intl.DateTimeFormat */
export function formatMonthYear(date: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric'
  }).format(date);
}

/** Formats a week range e.g. "Dec 6 – Dec 12, 2026" */
export function formatWeekRange(centerDate: Date): string {
  const start = getStartOfWeek(centerDate);
  const end = new Date(start);
  end.setDate(end.getDate() + 6);

  const startMonth = new Intl.DateTimeFormat('en-US', { month: 'short' }).format(start);
  const endMonth = new Intl.DateTimeFormat('en-US', { month: 'short' }).format(end);
  const startDay = start.getDate();
  const endDay = end.getDate();
  const startYear = start.getFullYear();
  const endYear = end.getFullYear();

  if (startYear !== endYear) {
    return `${startMonth} ${startDay}, ${startYear} – ${endMonth} ${endDay}, ${endYear}`;
  }
  if (startMonth !== endMonth) {
    return `${startMonth} ${startDay} – ${endMonth} ${endDay}, ${startYear}`;
  }
  return `${startMonth} ${startDay} – ${endDay}, ${startYear}`;
}

/** Formats time string e.g. "9:30 AM" */
export function formatTime(isoString: string): string {
  try {
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return '';
    return new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    }).format(date);
  } catch {
    return '';
  }
}

/** Formats full event time range e.g. "9:30 AM – 11:00 AM" or "All day" */
export function formatEventTimeRange(startIso: string, endIso: string, allDay?: boolean): string {
  if (allDay) return 'All day';
  const startStr = formatTime(startIso);
  const endStr = formatTime(endIso);
  if (startStr && endStr) return `${startStr} – ${endStr}`;
  return startStr || endStr || 'All day';
}

/** Filters and sorts events for a given target date */
export function getEventsForDate(events: CalendarEvent[], targetDate: Date): CalendarEvent[] {
  const targetDateStr = toLocalDateString(targetDate);

  const matching = events.filter((event) => {
    // Check if start date matches (either ISO timestamp or YYYY-MM-DD)
    if (event.start.startsWith(targetDateStr)) {
      return true;
    }
    // Check Date parsing for ISO string
    const eventStartDate = new Date(event.start);
    if (!isNaN(eventStartDate.getTime())) {
      if (toLocalDateString(eventStartDate) === targetDateStr) {
        return true;
      }
    }
    return false;
  });

  // Sort: allDay events first, then chronological by start
  return matching.sort((a, b) => {
    if (a.allDay && !b.allDay) return -1;
    if (!a.allDay && b.allDay) return 1;
    return new Date(a.start).getTime() - new Date(b.start).getTime();
  });
}
