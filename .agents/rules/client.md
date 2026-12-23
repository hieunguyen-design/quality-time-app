---
trigger: glob
globs: "**/client/**"
---

# Client Workspace Rules (`@quality-time/client`)

Apply these rules whenever editing files under `client/`:

1. **Styling & Tailwind v4**:
   - Tailwind CSS v4 is configured via `@tailwindcss/vite` and `@import 'tailwindcss';` in `client/src/index.css` (no `tailwind.config.js`).
   - Placed stickers must remain transparent with die-cut outlines (`.sticker-die-cut-month` and `.sticker-die-cut-week`) — never add solid card backgrounds or borders around placed emoji stickers.
2. **Pointer Gestures & Performance (`StickerPlacementItem.tsx`)**:
   - Keep mutable drag coordinates and listener references in `useRef` and update the floating drag portal's `transform: translate3d(...)` directly via DOM ref rather than triggering React state re-renders on every `pointermove`.
   - Preserve the 3-way pointer gesture distinction:
     - **Short click** (`< 5px` movement before `HOLD_TO_DELETE_MS`): toggles `StickerPopover`.
     - **Move drag** (`>= 5px` movement before `HOLD_TO_DELETE_MS`): moves sticker across `[data-date]` targets (`date` only in MonthView; `date`, `x%`, `y%` in WeekView).
     - **Hold-to-trash** (`HOLD_TO_DELETE_MS = 1000`ms stationary hold): activates `[data-trash-bin="true"]` drop zone and deletes only if released over the trash bin.
   - Always clean up `window` pointer/blur listeners and timeouts on unmount and pointer cancel.
3. **Optimistic Updates**:
   - Placement mutations (move, resize, rename, delete) in `App.tsx` should update local React state optimistically and roll back to the previous snapshot if the API call rejects.
4. **Testing (`Vitest` + `@testing-library/react`)**:
   - Mock `fetch` in component tests and wrap timer/pointer state transitions in `act(...)` to avoid React warnings.
   - Run `npm run test:client` inside the standard sandbox after UI changes.
