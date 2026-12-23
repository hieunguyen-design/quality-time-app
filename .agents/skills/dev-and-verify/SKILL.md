---
name: dev-and-verify
description: >-
  Use this skill when bootstrapping a worktree, running builds, typechecks,
  unit/integration tests, starting local dev servers, or verifying the Quality Time
  UI in Antigravity's browser subagent.
---

# Quality Time: Dev, Test & Verification Workflow

Follow this runbook to build, test, and verify changes in `quality-time-app` within Antigravity.

## 1. Worktree Bootstrap
When working in a fresh Antigravity git worktree where `node_modules/` or `shared/dist/` does not yet exist:
```bash
npm install --prefer-offline --no-audit --no-fund
```
`npm install` automatically triggers `prepare`, compiling `@quality-time/shared` so both `server` and `client` resolve shared TypeScript declarations.

## 2. Sandboxed Verification (Always Run First)
The following checks require **no network or port binding** and run cleanly in Standard Sandbox Mode (`BypassSandbox: false`):
```bash
npm run typecheck && npm run test:client && npm run build
```
- If you edited `shared/src/`, `npm run build` or `npm run build --workspace=shared` updates `shared/dist/` before downstream packages check against it.

## 3. Server Integration Tests (`MongoMemoryServer`)
`server` tests (`server/src/tests/*.test.ts`) start an ephemeral `mongod` process and `supertest` HTTP listener on `127.0.0.1`:
1. `server/src/tests/mongoTestHelper.ts` automatically detects a local `mongod` binary (`/opt/homebrew/bin/mongod` or `/usr/local/bin/mongod`, or `MONGOMS_SYSTEM_BINARY`) so no internet download from `fastdl.mongodb.org` is needed when MongoDB is installed locally.
2. Because Antigravity's standard sandbox blocks localhost TCP socket binding (`EPERM 127.0.0.1`), run only the server test command with `BypassSandbox: true`:
```bash
npm run test:server
```

## 4. Running the Local Dev Stack & Browser Subagent Verification
1. Ensure `server/.env` exists (copy from `server/.env.example` and point `MONGODB_URI` to a running local MongoDB or Atlas cluster). Note: the frontend calendar views and mock events work even if MongoDB is offline, while sticker persistence requires MongoDB on `http://localhost:4000`.
2. Start dev servers as a background daemon (`IsDaemon: true`, `BypassSandbox: true` for port binding on `4000` and `5173`):
```bash
npm run dev
```
3. Immediately delegate interactive UI inspection (`http://localhost:5173`) to the `browser` subagent (`Model: "flash"`) rather than probing with `curl`. Verify Month/Week switching, sidebar member/calendar toggles, creating a sticker, placing/moving/resizing via popover, and hold-to-trash.
