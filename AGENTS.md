# Agent Instructions: Quality Time — Family Calendar & Sticker Web App

## 1. Project Overview
**Quality Time** (`quality-time-app`) is a responsive, cross-browser web application (desktop, tablet, and mobile browsers) serving as a shared **Family Calendar**. It combines two core capabilities:
1. **Google Calendar Sharing & Sync**: Family members connect their Google accounts, choose which Google Calendars to share with the family group, and view/manage events in a unified calendar.
2. **Custom Emoji Stickers**: Users create reusable stickers defined by an **emoji** and a **custom name** (e.g., `🍕` "Pizza Night", `⚽` "Soccer", `🧹` "Chores", or auto-named from Unicode metadata) and place, move, resize, rename, or trash them on calendar dates.

## 2. Monorepo Architecture & Stack
The repository uses **npm workspaces** (`shared`, `server`, `client`):
- **`shared/` (`@quality-time/shared`)**: Shared TypeScript domain interfaces (`User`, `Family`, `FamilyMember`, `ConnectedCalendar`, `Sticker`, `StickerPlacement`, `CalendarEvent`) and constants (`MOCK_FAMILY_ID`). Must be built (`npm run build --workspace=shared`) so `server` and `client` resolve `dist/` types.
- **`client/` (`@quality-time/client`)**: React 19 + TypeScript + Vite 6 + Tailwind CSS v4 (`@tailwindcss/vite`), `lucide-react` icons, custom pointer-event sticker gesture engine, and Vitest + React Testing Library (`jsdom`). Dev server runs on `http://localhost:5173` and proxies `/api` to `http://localhost:4000`.
- **`server/` (`@quality-time/server`)**: Node.js + Express 4 + TypeScript (`tsx`) + **MongoDB / Mongoose 8**, `zod`, and `unicode-emoji-json` for offline emoji-to-name resolution. Integration tests use Jest + `supertest` + `mongodb-memory-server`. Runs on `http://localhost:4000`.
- **External Integration (Target)**: Google Identity Services (OAuth 2.0) and Google Calendar API v3 (`calendarList.list`, `events.list`, `events.insert`, `events.patch`, `events.delete`, and `events.watch` webhooks or periodic sync).
- **Least-Privilege OAuth Scopes**:
  - `openid email profile`
  - `https://www.googleapis.com/auth/calendar.readonly` for view-only shared calendars
  - Request `https://www.googleapis.com/auth/calendar.events` incrementally only when a user enables creating/editing events from the app.

## 3. Current Implementation Status vs. Roadmap
- **Implemented**:
  - Monorepo workspace setup, `.env.example` templates, and `/api/health` endpoint with MongoDB connection status.
  - Full **Custom Emoji Stickers** CRUD & **Sticker Placements** REST API (`GET/POST/DELETE /api/stickers`, `GET/POST/PATCH/DELETE /api/sticker-placements`) backed by MongoDB/Mongoose (`Sticker` and `StickerPlacement` models), scoped to `MOCK_FAMILY_ID` (`mock-family-1`).
  - Auto-naming stickers via `unicode-emoji-json` when the optional name input is left blank, plus duplicate `(familyId, emoji, name)` prevention.
  - Unified **Month** and **Week** calendar views, date navigation (`Prev`, `Today`, `Next`), collapsible **Family Calendars** sidebar with per-member & per-calendar visibility toggles, copyable family invite code, sync button + "Synced at" footer, and **EventModal** with read/write permission indicators.
  - Rich **Sticker Interactions**: collapsible `StickerPanel` tray, click-to-place (pinned bottom row in Month view; exact `x%`/`y%` coordinates in Week view), pointer drag-to-move across dates, **1000ms hold-to-trash** gesture with SVG progress ring and floating `TrashBinDropZone`, short-click `StickerPopover` for inline placement rename and live resize (`28px`–`96px`), die-cut CSS outlines, and optimistic updates with rollback.
  - Local `MockCalendarAdapter` (`client/src/mock/calendarData.ts`) providing dynamic events anchored around today for the Rivera Family.
- **Planned / Not Yet Implemented**:
  - Real Google OAuth 2.0 flow, encrypted refresh token storage, and live `GoogleCalendarServiceAdapter`.
  - Real user authentication, multi-family creation/join flows, and replacing `MOCK_FAMILY_ID` with authenticated `familyId` middleware.
  - Day/Agenda view, recurring event expansion, event creation/editing UI for `write` calendars, event-targeted sticker placements, pre-delete warning when a saved sticker has active placements, and filtering/highlighting dates by sticker.

## 4. Core Functional Requirements

### 4.1 Family Groups & Google Calendar Sharing
- Users can create a family group or join one via an expiring invite link/code.
- Each member connects one or more Google accounts and toggles which calendars are visible to the family.
- Assign each member/calendar a distinct color and visibility filter toggle in the sidebar/header.
- Support Month, Week, and Day/Agenda views with clear timezone handling (default to browser timezone, store event timestamps with explicit timezone/UTC).
- Support read-only vs. editable permissions per shared calendar, respecting Google Calendar ACLs.
- Handle expired/revoked Google tokens gracefully with a non-blocking reconnect prompt.

### 4.2 Custom Emoji Stickers
- **Create Sticker**: Users choose/type a valid emoji and an optional custom name (1–24 characters trimmed; auto-resolved from emoji metadata if omitted). Prevent duplicate `(familyId, emoji, name)` entries with a clear inline error message.
- **Manage Stickers**: Edit or delete stickers cleanly; deleting a sticker removes or warns about existing placements.
- **Place, Move, Resize & Remove Stickers**:
  - Support **click-to-place** and **pointer drag-and-drop** across date cells/columns, **short-click popover** (rename + size slider `28`–`96`), and **hold-to-trash** (`1000ms` stationary press -> drag to `TrashBinDropZone`).
  - Render accessible `aria-label` (`"<name> sticker"`), tooltip/popover, and keyboard focusability.
  - Provide sticker filtering/highlighting when extending calendar search/filter controls.

## 5. Data Model Guidelines
Keep all MongoDB/Mongoose collections normalized, indexed, and scoped by `familyId` (transforming `_id` to `id` and stripping `__v` in `toJSON`):
- **Implemented Models (`server/src/models/`)**:
  - `Sticker`: `familyId`, `emoji`, `name` (1–24 chars), `createdAt` — unique compound index `{ familyId: 1, emoji: 1, name: 1 }`.
  - `StickerPlacement`: `familyId`, `stickerId` (`ObjectId` ref `Sticker`), `date` (`YYYY-MM-DD`), `name`, `emoji`, `x` (`0`–`100`), `y` (`0`–`100`), `size` (`28`–`96`, default `48`), `createdAt` — compound index `{ familyId: 1, date: 1 }`.
- **Planned Models (shared types already in `@quality-time/shared`)**:
  - `User`: `email`, `displayName`, `avatarUrl`, `timezone`, encrypted OAuth token fields (server-only, never serialized to client).
  - `Family` & `FamilyMember`: `name`, `inviteCode`, `familyId`, `userId`, `role` (`owner` | `member`), `memberColor`.
  - `ConnectedCalendar`: `familyId`, `ownerUserId`, `googleCalendarId`, `title`, `color`, `accessLevel` (`read` | `write`), `isShared`, `syncToken`.

> **Important**: Always store sticker placements in MongoDB rather than mutating Google Calendar event titles/descriptions, keeping shared Google Calendars clean for external clients.

## 6. Cross-Browser, UX & Security Standards
- **Browser Compatibility**: Test layout, emoji rendering, `Intl.DateTimeFormat`, and pointer/touch interactions (`touch-action: none` on draggable stickers) across Chromium, WebKit (Safari iOS/macOS), and Gecko (Firefox). Avoid browser-only APIs without fallbacks.
- **Accessibility**: Maintain keyboard navigation (`tabIndex`, `Enter`/`Escape`), visible focus rings (`focus-visible:ring-2`), WCAG AA contrast, and screen-reader labels combining sticker name and role.
- **Security & Privacy**:
  - Never expose Google OAuth client secrets, session secrets, MongoDB credentials, or refresh tokens to the browser; encrypt OAuth tokens at rest on the server and sanitize URIs in logs.
  - Enforce `familyId` authorization checks on every API endpoint.
  - Render all user-supplied sticker names and calendar event text as plain text (never `dangerouslySetInnerHTML`).
- **Resilience**: Keep cached/last-synced calendar state visible with a clear "Synced at" timestamp and retry controls on API/network failures, and roll back optimistic UI updates on error.

## 7. Antigravity Workflow & Verification Rules
1. **Worktree Bootstrap**: In a fresh Antigravity git worktree, run `npm install --prefer-offline` first (which also builds `@quality-time/shared` via `prepare`).
2. **Sandbox Execution**:
   - `npm run typecheck`, `npm run build`, and `npm run test:client` run cleanly inside Antigravity's standard terminal sandbox (`BypassSandbox: false`).
   - `npm run test:server` spins up `MongoMemoryServer` + `supertest` on `127.0.0.1`, which requires localhost TCP socket permissions (`BypassSandbox: true`). A local `mongod` binary (e.g., `/opt/homebrew/bin/mongod`) is auto-detected by `server/src/tests/mongoTestHelper.ts` so no internet download is needed.
3. **Browser Verification**: For visual UI or multi-step pointer/sticker testing, start the dev stack (`npm run dev`) and delegate live inspection of `http://localhost:5173` to Antigravity's `browser` subagent rather than scraping with `curl`.
4. **Pre-Completion Gate**: Before finishing any code change, run `npm run typecheck`, unit/integration tests (`npm test`), and `npm run build`, and clearly report any unverified external Google OAuth steps. Check `.agents/skills/` for specialized project runbooks.
