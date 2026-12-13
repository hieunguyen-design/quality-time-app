import { describe, it, expect } from 'vitest';
import {
  toLocalDateString,
  isSameDay,
  isTodayDate,
  getStartOfWeek,
  addMonths,
  addWeeks,
  getCalendarDaysForMonth,
  getWeekDays,
  formatMonthYear,
  formatWeekRange,
  formatTime,
  formatEventTimeRange,
  getEventsForDate
} from '../utils/dateUtils';
import { CalendarEvent } from '@quality-time/shared';

describe('dateUtils', () => {
  it('formats dates to YYYY-MM-DD correctly', () => {
    const d = new Date(2026, 11, 11); // December 11, 2026
    expect(toLocalDateString(d)).toBe('2026-12-11');
  });

  it('checks isSameDay accurately', () => {
    const d1 = new Date(2026, 11, 11, 9, 30);
    const d2 = new Date(2026, 11, 11, 18, 45);
    const d3 = new Date(2026, 11, 12, 9, 30);
    expect(isSameDay(d1, d2)).toBe(true);
    expect(isSameDay(d1, d3)).toBe(false);
  });

  it('detects isTodayDate for today', () => {
    expect(isTodayDate(new Date())).toBe(true);
    expect(isTodayDate(new Date(2000, 0, 1))).toBe(false);
  });

  it('calculates getStartOfWeek starting on Sunday', () => {
    // 2026-12-11 is Friday
    const friday = new Date(2026, 11, 11);
    const start = getStartOfWeek(friday);
    expect(start.getDay()).toBe(0); // Sunday
    expect(toLocalDateString(start)).toBe('2026-12-06');
  });

  it('adds and subtracts months correctly', () => {
    const base = new Date(2026, 0, 15); // Jan 15, 2026
    const nextMonth = addMonths(base, 1);
    expect(nextMonth.getMonth()).toBe(1); // Feb
    const prevMonth = addMonths(base, -1);
    expect(prevMonth.getFullYear()).toBe(2025);
    expect(prevMonth.getMonth()).toBe(11); // Dec 2025
  });

  it('adds and subtracts weeks correctly', () => {
    const base = new Date(2026, 11, 11);
    const nextWeek = addWeeks(base, 1);
    expect(toLocalDateString(nextWeek)).toBe('2026-12-18');
    const prevWeek = addWeeks(base, -1);
    expect(toLocalDateString(prevWeek)).toBe('2026-12-04');
  });

  it('generates 35 or 42 grid cells for month view', () => {
    const dec2026 = new Date(2026, 11, 11);
    const cells = getCalendarDaysForMonth(dec2026);
    expect([35, 42]).toContain(cells.length);
    expect(cells.length % 7).toBe(0);

    const currentMonthCells = cells.filter((c) => c.isCurrentMonth);
    expect(currentMonthCells.length).toBe(31); // 31 days in December
  });

  it('generates 7 days for week view', () => {
    const midWeek = new Date(2026, 11, 11);
    const week = getWeekDays(midWeek);
    expect(week.length).toBe(7);
    expect(week[0].dayName).toBe('Sun');
    expect(week[6].dayName).toBe('Sat');
  });

  it('formats month and year properly', () => {
    const d = new Date(2026, 11, 1);
    expect(formatMonthYear(d)).toBe('December 2026');
  });

  it('formats week ranges properly', () => {
    const d = new Date(2026, 11, 11); // in Dec 6-12
    const range = formatWeekRange(d);
    expect(range).toContain('Dec');
    expect(range).toContain('2026');
  });

  it('formats time and event time ranges', () => {
    const timeFormatted = formatTime('2026-12-11T09:30:00.000Z');
    expect(timeFormatted).toContain(':');

    const allDayText = formatEventTimeRange('2026-12-11', '2026-12-11', true);
    expect(allDayText).toBe('All day');

    const timedText = formatEventTimeRange(
      '2026-12-11T09:30:00.000Z',
      '2026-12-11T11:00:00.000Z',
      false
    );
    expect(timedText).toContain('AM');
  });

  it('filters events for a specific date', () => {
    const target = new Date(2026, 11, 11);
    const events: CalendarEvent[] = [
      {
        id: '1',
        calendarId: 'c1',
        familyId: 'f1',
        title: 'Meeting',
        start: '2026-12-11T10:00:00.000Z',
        end: '2026-12-11T11:00:00.000Z',
        allDay: false
      },
      {
        id: '2',
        calendarId: 'c1',
        familyId: 'f1',
        title: 'Other Day',
        start: '2026-12-12T10:00:00.000Z',
        end: '2026-12-12T11:00:00.000Z',
        allDay: false
      }
    ];

    const matched = getEventsForDate(events, target);
    expect(matched.length).toBe(1);
    expect(matched[0].id).toBe('1');
  });
});
