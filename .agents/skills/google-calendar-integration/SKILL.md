---
name: google-calendar-integration
description: >-
  Use this skill when implementing or updating Google OAuth 2.0 authentication,
  Google Calendar API v3 sync, family group membership, or migrating away from
  MockCalendarAdapter and MOCK_FAMILY_ID.
---

# Google Calendar & Family Auth Integration Runbook

Currently, family groups, members, connected calendars, and events are served on the client via `MockCalendarAdapter` (`client/src/mock/calendarData.ts`), while stickers use `MOCK_FAMILY_ID = 'mock-family-1'`. Follow these steps when wiring live Google Calendar & multi-family support.

## 1. Least-Privilege OAuth 2.0 Scopes
- **Initial sign-in & calendar discovery**:
  - `openid email profile`
  - `https://www.googleapis.com/auth/calendar.readonly`
- **Incremental authorization (write access)**:
  - Request `https://www.googleapis.com/auth/calendar.events` **only** when a user explicitly enables event creation/editing on a writable calendar.
- **Token Security**:
  - Exchange authorization codes strictly on `server/` using `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_REDIRECT_URI` (`server/.env.example`).
  - Encrypt `refresh_token` and `access_token` at rest (e.g., AES-256-GCM keyed from a server secret) in MongoDB. Never return tokens in `toJSON` responses.

## 2. Backend Mongoose Models & Middleware (`server/src/`)
1. Create Mongoose models matching `@quality-time/shared` interfaces:
   - `User` (`email`, `displayName`, `avatarUrl`, `timezone`, encrypted Google OAuth credentials)
   - `Family` (`name`, `inviteCode` with expiration, `createdAt`)
   - `FamilyMember` (`familyId`, `userId`, `role`: `'owner' | 'member'`, `memberColor`)
   - `ConnectedCalendar` (`familyId`, `ownerUserId`, `googleCalendarId`, `title`, `color`, `accessLevel`: `'read' | 'write'`, `isShared`, `syncToken`)
2. Add authentication + `familyId` authorization middleware in `server/src/middleware/` and replace `const MOCK_FAMILY_ID = 'mock-family-1'` in `stickers.ts` and `stickerPlacements.ts` with the verified `req.familyId`.

## 3. Sync & Adapter Architecture
1. Preserve the `CalendarServiceAdapter` interface in `client/src/mock/calendarData.ts` (move interface to `client/src/api/` or `@quality-time/shared`):
   - Keep `MockCalendarAdapter` selectable via env flag (e.g., `VITE_USE_MOCK_CALENDAR=true`) so local dev and automated tests run without live Google OAuth credentials.
   - Implement `ApiCalendarAdapter` calling `/api/families`, `/api/calendars`, and `/api/events`.
2. Use `syncToken` on `ConnectedCalendar` for incremental `events.list` sync, falling back to full window sync on HTTP `410 Gone`.
3. Surface HTTP `401`/`invalid_grant` token revocations as a non-blocking reconnect banner in `Sidebar.tsx` / `CalendarHeader.tsx`, and keep last-synced events visible on `429` or network errors.
4. **Never mutate Google Calendar event titles or descriptions to store stickers** — keep `StickerPlacement` documents purely in MongoDB.
