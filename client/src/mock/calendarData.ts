import {
  Family,
  FamilyMemberDetail,
  ConnectedCalendar,
  CalendarEvent
} from '@quality-time/shared';

// Single family group
export const mockFamily: Family = {
  id: 'fam_rivera_01',
  name: 'Rivera Family',
  inviteCode: 'RIVERA-7721',
  createdAt: '2026-01-01T00:00:00.000Z'
};

// Family members with distinct colors (Alex: Blue #2563EB, Sam: Emerald #059669, Kids: Amber #D97706)
export const mockFamilyMembers: FamilyMemberDetail[] = [
  {
    familyId: 'fam_rivera_01',
    userId: 'user_alex',
    role: 'owner',
    memberColor: '#2563EB', // Blue
    user: {
      id: 'user_alex',
      displayName: 'Alex Rivera',
      email: 'alex.rivera@example.com',
      avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop&crop=faces',
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/New_York'
    }
  },
  {
    familyId: 'fam_rivera_01',
    userId: 'user_sam',
    role: 'member',
    memberColor: '#059669', // Emerald
    user: {
      id: 'user_sam',
      displayName: 'Sam Rivera',
      email: 'sam.rivera@example.com',
      avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop&crop=faces',
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/New_York'
    }
  },
  {
    familyId: 'fam_rivera_01',
    userId: 'user_kids',
    role: 'member',
    memberColor: '#D97706', // Amber
    user: {
      id: 'user_kids',
      displayName: 'Maya & Leo (Kids)',
      email: 'kids.rivera@example.com',
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/New_York'
    }
  }
];

// Connected Google Calendars per member
export const mockConnectedCalendars: ConnectedCalendar[] = [
  {
    id: 'cal_alex_work',
    familyId: 'fam_rivera_01',
    ownerUserId: 'user_alex',
    googleCalendarId: 'alex.work@example.com',
    title: "Alex's Work",
    color: '#2563EB',
    accessLevel: 'read',
    isShared: true
  },
  {
    id: 'cal_alex_personal',
    familyId: 'fam_rivera_01',
    ownerUserId: 'user_alex',
    googleCalendarId: 'alex.personal@example.com',
    title: "Alex's Personal",
    color: '#3B82F6',
    accessLevel: 'write',
    isShared: true
  },
  {
    id: 'cal_sam_schedule',
    familyId: 'fam_rivera_01',
    ownerUserId: 'user_sam',
    googleCalendarId: 'sam.schedule@example.com',
    title: "Sam's Schedule",
    color: '#059669',
    accessLevel: 'write',
    isShared: true
  },
  {
    id: 'cal_kids_activities',
    familyId: 'fam_rivera_01',
    ownerUserId: 'user_kids',
    googleCalendarId: 'kids.activities@example.com',
    title: 'School & Activities',
    color: '#D97706',
    accessLevel: 'read',
    isShared: true
  }
];

// Helper to create dates anchored relative to today
function getDateOffset(daysOffset: number, hours: number, minutes = 0): string {
  const date = new Date();
  date.setDate(date.getDate() + daysOffset);
  date.setHours(hours, minutes, 0, 0);
  return date.toISOString();
}

function getDateOnlyOffset(daysOffset: number): string {
  const date = new Date();
  date.setDate(date.getDate() + daysOffset);
  return date.toISOString().split('T')[0];
}

// Generates dynamic mock events anchored around the current date
export function generateMockEvents(): CalendarEvent[] {
  return [
    {
      id: 'evt_01',
      calendarId: 'cal_alex_work',
      familyId: 'fam_rivera_01',
      title: 'Sprint Planning',
      description: 'Review product roadmap and upcoming deliverables with engineering team.',
      start: getDateOffset(0, 9, 30),
      end: getDateOffset(0, 11, 0),
      allDay: false,
      location: 'Google Meet',
      color: '#2563EB'
    },
    {
      id: 'evt_02',
      calendarId: 'cal_sam_schedule',
      familyId: 'fam_rivera_01',
      title: 'Pediatrician Checkup',
      description: 'Annual wellness checkup for Maya and Leo.',
      start: getDateOffset(0, 14, 0),
      end: getDateOffset(0, 15, 30),
      allDay: false,
      location: 'Downtown Health Center, Suite 400',
      color: '#059669'
    },
    {
      id: 'evt_03',
      calendarId: 'cal_kids_activities',
      familyId: 'fam_rivera_01',
      title: 'Piano Lessons',
      description: 'Weekly rehearsal with Ms. Clara.',
      start: getDateOffset(0, 16, 30),
      end: getDateOffset(0, 17, 30),
      allDay: false,
      location: 'Community Arts Center',
      color: '#D97706'
    },
    {
      id: 'evt_04',
      calendarId: 'cal_alex_personal',
      familyId: 'fam_rivera_01',
      title: 'Family Movie Night 🍿',
      description: 'Kids pick the movie! Popcorn and snacks.',
      start: getDateOffset(1, 19, 0),
      end: getDateOffset(1, 21, 30),
      allDay: false,
      location: 'Living Room',
      color: '#3B82F6'
    },
    {
      id: 'evt_05',
      calendarId: 'cal_kids_activities',
      familyId: 'fam_rivera_01',
      title: 'Soccer Match vs Eagles',
      description: 'Arrive 20 mins early for warm-ups.',
      start: getDateOffset(2, 10, 0),
      end: getDateOffset(2, 12, 0),
      allDay: false,
      location: 'Westside Sports Complex Field 3',
      color: '#D97706'
    },
    {
      id: 'evt_06',
      calendarId: 'cal_sam_schedule',
      familyId: 'fam_rivera_01',
      title: 'Farmers Market & Grocery',
      description: 'Get fresh produce, eggs, and sourdough.',
      start: getDateOffset(2, 13, 0),
      end: getDateOffset(2, 14, 30),
      allDay: false,
      location: 'Union Square Market',
      color: '#059669'
    },
    {
      id: 'evt_07',
      calendarId: 'cal_alex_work',
      familyId: 'fam_rivera_01',
      title: 'Quarterly Executive Review',
      description: 'Presenting calendar platform metrics and adoption goals.',
      start: getDateOffset(4, 13, 0),
      end: getDateOffset(4, 14, 30),
      allDay: false,
      location: 'Virtual Conference Rm A',
      color: '#2563EB'
    },
    {
      id: 'evt_08',
      calendarId: 'cal_sam_schedule',
      familyId: 'fam_rivera_01',
      title: 'Yoga Class',
      description: 'Vinyasa flow session.',
      start: getDateOffset(-2, 8, 0),
      end: getDateOffset(-2, 9, 0),
      allDay: false,
      location: 'Breathe Yoga Studio',
      color: '#059669'
    },
    {
      id: 'evt_09',
      calendarId: 'cal_kids_activities',
      familyId: 'fam_rivera_01',
      title: 'School Science Fair',
      description: 'All-day exhibition in the school gymnasium.',
      start: getDateOnlyOffset(5),
      end: getDateOnlyOffset(5),
      allDay: true,
      location: 'Lincoln Elementary School',
      color: '#D97706'
    },
    {
      id: 'evt_10',
      calendarId: 'cal_alex_personal',
      familyId: 'fam_rivera_01',
      title: 'Neighborhood Bike Ride 🚲',
      description: 'Easy 5-mile loop along the greenway.',
      start: getDateOffset(-4, 15, 0),
      end: getDateOffset(-4, 17, 0),
      allDay: false,
      location: 'Riverside Trailhead',
      color: '#3B82F6'
    },
    {
      id: 'evt_11',
      calendarId: 'cal_sam_schedule',
      familyId: 'fam_rivera_01',
      title: 'Dental Cleaning',
      description: 'Routine 6-month checkup.',
      start: getDateOffset(8, 11, 0),
      end: getDateOffset(8, 12, 0),
      allDay: false,
      location: 'Bay Dental Care',
      color: '#059669'
    },
    {
      id: 'evt_12',
      calendarId: 'cal_alex_personal',
      familyId: 'fam_rivera_01',
      title: 'Date Night Dinner ✨',
      description: 'Table reserved under Rivera.',
      start: getDateOffset(6, 19, 30),
      end: getDateOffset(6, 22, 0),
      allDay: false,
      location: 'Osteria Bella',
      color: '#3B82F6'
    }
  ];
}

// Initial mock events instance
export const mockEvents: CalendarEvent[] = generateMockEvents();

// Calendar Service Adapter Interface
export interface CalendarServiceAdapter {
  getFamily(): Promise<Family>;
  getFamilyMembers(): Promise<FamilyMemberDetail[]>;
  getConnectedCalendars(): Promise<ConnectedCalendar[]>;
  getEvents(startDate?: string, endDate?: string): Promise<CalendarEvent[]>;
}

// Local Mock Implementation of the Calendar Service Adapter
// When ready to connect real Google Calendar API, swap this adapter with GoogleCalendarServiceAdapter.
export class MockCalendarAdapter implements CalendarServiceAdapter {
  async getFamily(): Promise<Family> {
    return Promise.resolve(mockFamily);
  }

  async getFamilyMembers(): Promise<FamilyMemberDetail[]> {
    return Promise.resolve(mockFamilyMembers);
  }

  async getConnectedCalendars(): Promise<ConnectedCalendar[]> {
    return Promise.resolve(mockConnectedCalendars);
  }

  async getEvents(): Promise<CalendarEvent[]> {
    return Promise.resolve(mockEvents);
  }
}

export const calendarService: CalendarServiceAdapter = new MockCalendarAdapter();
