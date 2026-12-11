# Quality Time - Shared Family Calendar & Sticker Web App

A cross-browser web application for families to share Google Calendars and coordinate schedules with custom emoji stickers.

## Project Structure

```text
quality-time-app/
├── package.json           # Root workspace config (npm workspaces)
├── shared/                # Shared TypeScript types & contracts
├── client/                # React 19 + Vite + Tailwind CSS frontend
└── server/                # Node.js + Express + MongoDB backend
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

### 4. Run Tests & Typechecks
```bash
# Run tests
npm test

# Run type checks
npm run typecheck

# Build all packages
npm run build
```
