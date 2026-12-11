export interface User {
  id: string;
  email: string;
  displayName: string;
  avatarUrl?: string;
  timezone: string;
}

export interface Family {
  id: string;
  name: string;
  inviteCode: string;
  createdAt: string;
}

export type FamilyMemberRole = 'owner' | 'member';

export interface FamilyMember {
  familyId: string;
  userId: string;
  role: FamilyMemberRole;
  memberColor: string;
}

export type AccessLevel = 'read' | 'write';

export interface ConnectedCalendar {
  id: string;
  familyId: string;
  ownerUserId: string;
  googleCalendarId: string;
  title: string;
  color: string;
  accessLevel: AccessLevel;
  isShared: boolean;
  syncToken?: string;
}

export interface Sticker {
  id: string;
  familyId: string;
  createdByUserId: string;
  emoji: string;
  name: string;
  createdAt: string;
}

export type StickerTargetType = 'date' | 'event';

export interface StickerPlacement {
  id: string;
  familyId: string;
  stickerId: string;
  targetType: StickerTargetType;
  targetDate?: string; // YYYY-MM-DD
  googleEventId?: string;
  placedByUserId: string;
  createdAt: string;
}

export interface CalendarEvent {
  id: string;
  calendarId: string;
  familyId: string;
  title: string;
  description?: string;
  start: string; // ISO 8601
  end: string;   // ISO 8601
  allDay: boolean;
  location?: string;
  color?: string;
}
