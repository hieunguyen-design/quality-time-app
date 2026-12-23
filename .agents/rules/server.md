---
trigger: glob
globs: "**/server/**, **/shared/**"
---

# Server & Shared Workspace Rules (`@quality-time/server` & `@quality-time/shared`)

Apply these rules whenever editing files under `server/` or `shared/`:

1. **Shared Contracts First**:
   - Keep API payload shapes and domain interfaces synchronized in `shared/src/types/index.ts`.
   - Whenever `shared/src/` changes, rebuild `@quality-time/shared` (`npm run build --workspace=shared`) before typechecking or running `server` / `client`.
2. **Mongoose Schema Conventions (`server/src/models/`)**:
   - Every tenant-scoped model MUST include `familyId: { type: String, required: true, index: true }`.
   - Configure `toJSON.transform` on every schema to map `_id` -> `id` (string), stringify `ObjectId` references, and delete `_id` and `__v` so JSON responses match `@quality-time/shared` interfaces.
3. **Validation & Security**:
   - Validate `Types.ObjectId.isValid(...)` before querying by document ID and return `400` on malformed IDs.
   - Enforce `YYYY-MM-DD` date validation, sticker name length (`1..24` trimmed, falling back to `resolveEmojiName`), coordinate clamping (`x`, `y` in `[0, 100]`), and size clamping (`size` in `[28, 96]`, default `48`).
   - Never log raw `MONGODB_URI`, OAuth client secrets, or user tokens; always mask credentials (see `sanitizeMongoUri` in `server/src/config/db.ts`).
4. **Integration Tests (`Jest` + `Supertest` + `MongoMemoryServer`)**:
   - Use `createTestMongoServer()` from `server/src/tests/mongoTestHelper.ts` in test suites so `MongoMemoryServer` automatically reuses a local `mongod` binary when offline.
   - Note that `MongoMemoryServer` + `supertest` bind localhost TCP ports (`127.0.0.1`), which requires `BypassSandbox: true` when executed from Antigravity's `run_command` tool.
