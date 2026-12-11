# Agent Instructions: Family Calendar & Sticker Web App

## 1. Project Overview
Build a responsive, cross-browser web application (desktop, tablet, and mobile browsers) serving as a shared **Family Calendar**. It combines two core capabilities:
1. **Google Calendar Sharing & Sync**: Family members connect their Google accounts, choose which Google Calendars to share with the family group, and view/manage events in a unified calendar.
2. **Custom Emoji Stickers**: Users create reusable stickers defined by an **emoji** and a **custom name** (e.g., `🍕` "Pizza Night", `⚽` "Soccer", `🧹` "Chores") and place them onto calendar dates or specific events as visual markers.

## 2. Architecture & Recommended Stack
- **Frontend**: React + TypeScript (Vite), Tailwind CSS, accessible keyboard/pointer controls, PWA-ready manifest so it runs smoothly in any modern browser (Chrome, Safari, Firefox, Edge).
- **Backend & Persistence**: Lightweight API (Node.js/TypeScript or serverless functions) + PostgreSQL (or Supabase/Firebase) to store family groups, shared calendar metadata, encrypted OAuth refresh tokens, custom stickers, and sticker placements.
- **External Integration**: Google Identity Services (OAuth 2.0) and Google Calendar API v3 (`calendarList.list`, `events.list`, `events.insert`, `events.patch`, `events.delete`, and `events.watch` webhooks or periodic sync).
- **Least-Privilege OAuth Scopes**:
  - `openid email profile`
  - `https://www.googleapis.com/auth/calendar.readonly` for view-only shared calendars
  - Request `https://www.googleapis.com/auth/calendar.events` only when a user enables creating/editing events from the app.

## 3. Core Functional Requirements

### 3.1 Family Groups & Google Calendar Sharing
- Users can create a family group or join one via an expiring invite link/code.
- Each member connects one or more Google accounts and toggles which calendars are visible to the family.
- Assign each member/calendar a distinct color and visibility filter toggle in the sidebar/header.
- Support Month, Week, and Day/Agenda views with clear timezone handling (default to browser timezone, store event timestamps with explicit timezone/UTC).
- Support read-only vs. editable permissions per shared calendar, respecting Google Calendar ACLs.
- Handle expired/revoked Google tokens gracefully with a non-blocking reconnect prompt.

### 3.2 Custom Emoji Stickers
- **Create Sticker**: Users enter a single valid emoji (via native input or built-in emoji picker) and a short, required name (1–24 characters, trimmed). Prevent duplicate `(familyId, emoji, name)` entries or surface a clear inline message.
- **Manage Stickers**: Edit sticker name/emoji or delete a sticker. Deleting a sticker must warn the user if it is already placed on dates/events and offer to remove existing placements.
- **Place & Remove Stickers**:
  - Support both **click-to-place** (accessibility-first, works cleanly on touch/mobile browsers) and **drag-and-drop** onto any date cell or event card.
  - Display the emoji on the calendar cell/event with the sticker's name shown in a tooltip, popover, and `aria-label` (e.g., `"Pizza Night sticker"`).
  - Allow one-click removal or reordering of stickers on a date/event.
  - Provide a filter to highlight or filter dates by sticker (e.g., show all `"Chores"` dates).

## 4. Data Model Guidelines
Keep core entities normalized and scoped by `family_id`:
- `users`: `id`, `email`, `display_name`, `avatar_url`, `timezone`
- `families` & `family_members`: `family_id`, `user_id`, `role` (`owner` | `member`), `member_color`
- `connected_calendars`: `id`, `family_id`, `owner_user_id`, `google_calendar_id`, `title`, `color`, `access_level` (`read` | `write`), `is_shared`, `sync_token`
- `stickers`: `id`, `family_id`, `created_by_user_id`, `emoji`, `name`, `created_at`
- `sticker_placements`: `id`, `family_id`, `sticker_id`, `target_type` (`date` | `event`), `target_date` (`YYYY-MM-DD`, nullable), `google_event_id` (nullable), `placed_by_user_id`, `created_at`

Note: Store sticker placements in the app database rather than mutating Google Calendar event titles/descriptions, so shared Google Calendars stay clean for external calendar clients.

## 5. Cross-Browser, UX & Security Standards
- **Browser Compatibility**: Test layout, emoji rendering, date formatting (`Intl.DateTimeFormat`), and pointer/touch interactions across Chromium, WebKit (Safari iOS/macOS), and Gecko (Firefox). Avoid browser-only APIs without fallbacks.
- **Accessibility**: Full keyboard navigation across calendar dates and the sticker tray; visible focus rings; WCAG AA color contrast; screen-reader labels combining emoji and sticker name.
- **Security & Privacy**:
  - Never expose Google OAuth client secrets or refresh tokens to the browser; encrypt tokens at rest on the server.
  - Enforce `family_id` authorization checks on every API endpoint.
  - Sanitize and render all user-supplied sticker names and calendar event text as plain text (no raw HTML injection).
- **Resilience**: Show cached/last-synced calendar state with a clear "Last synced" timestamp and retry controls if Google Calendar API rate limits (`429`) or network errors occur.

## 6. Agent Workflow & Verification Rules
1. Start by scaffolding the project structure, environment variable template (`.env.example`), and database schema before implementing UI features.
2. Provide a mock/local Google Calendar adapter so the app can be run and tested locally without live Google OAuth credentials.
3. Write unit tests for sticker validation, timezone/date-range math, and recurring event expansion, plus end-to-end tests covering:
   - Connecting and toggling a shared calendar.
   - Creating a custom emoji sticker with a name.
   - Placing, viewing (with name), filtering, and removing a sticker on both a date cell and an event.
4. Before finishing any change, run typecheck, linter, unit tests, and production build, and report any unverified external OAuth steps clearly.