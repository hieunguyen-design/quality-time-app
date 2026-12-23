# Quality Time - Shared Family Calendar & Sticker Web App

A cross-browser web application for families to share Google Calendars and coordinate schedules with custom emoji stickers.

## Project Structure

```text
quality-time-app/
├── AGENTS.md              # Root Antigravity workspace rules & architecture guide
├── .agents/               # Antigravity scoped rules (.agents/rules/) & skills (.agents/skills/)
├── package.json           # Root workspace config (npm workspaces)
├── shared/                # Shared TypeScript types & contracts (@quality-time/shared)
├── client/                # React 19 + Vite 6 + Tailwind CSS v4 frontend (@quality-time/client)
└── server/                # Node.js + Express + MongoDB/Mongoose backend (@quality-time/server)
```

## Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
Copy `.env.example` in `server/` and `client/`:
```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

### 3. Run Development Servers
To run both the server and client concurrently:
```bash
npm run dev
```
Or individually:
```bash
npm run dev:server  # Server runs on http://localhost:4000
npm run dev:client  # Client runs on http://localhost:5173
```

### 4. Run Tests, Typechecks & Build
```bash
# Run all tests (or individually via test:client / test:server)
npm test
npm run test:client
npm run test:server

# Run type checks across shared, server, and client
npm run typecheck

# Build all packages for production
npm run build
```

## Working with Google Antigravity

This repository is configured with native **Antigravity** customizations checked into version control:
- **`AGENTS.md`**: Always-on project context, stack conventions, implementation status, and security/verification rules.
- **`.agents/rules/`**: Glob-scoped rules for `client/` (Tailwind v4, pointer gesture engine, optimistic updates) and `server/` + `shared/` (Mongoose `toJSON` transforms, `familyId` scoping, validation).
- **`.agents/skills/`**: On-demand runbooks (`dev-and-verify`, `sticker-interactions`, `google-calendar-integration`).
