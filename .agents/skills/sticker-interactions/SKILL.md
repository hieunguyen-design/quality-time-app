---
name: sticker-interactions
description: >-
  Use this skill when modifying custom emoji stickers, sticker placements,
  pointer drag/hold-to-trash gestures, the sticker popover (rename/resize),
  die-cut CSS styles, or sticker unit/gesture tests.
---

# Custom Emoji Stickers & Gesture Engine Guide

## 1. End-to-End Architecture
- **Shared Types**: `Sticker` and `StickerPlacement` in `shared/src/types/index.ts`.
- **Backend API**:
  - `server/src/routes/stickers.ts`: `GET /api/stickers`, `POST /api/stickers` (auto-resolves blank names via `server/src/utils/emoji.ts` using `unicode-emoji-json`, enforces `1..24` chars and unique `{ familyId, emoji, name }`), `DELETE /api/stickers/:id` (cascades deletion to `StickerPlacement`).
  - `server/src/routes/stickerPlacements.ts`: `GET /api/sticker-placements?start=YYYY-MM-DD&end=YYYY-MM-DD`, `POST /api/sticker-placements`, `PATCH /api/sticker-placements/:id` (`date`, `x`, `y`, `name`, `size`), `DELETE /api/sticker-placements/:id`.
- **Frontend Components**:
  - `StickerPanel.tsx`: Collapsible right-hand tray with 12 preset emojis, custom emoji input, optional name input, selection toggle, and delete action.
  - `MonthView.tsx`: Renders placed stickers in a pinned bottom flex-wrap row inside each `[data-date="YYYY-MM-DD"]` cell (`viewType="month"`, fixed compact font size so events are never obscured).
  - `WeekView.tsx`: Renders placed stickers in an absolute overlay inside each `[data-date="YYYY-MM-DD"]` day column (`viewType="week"`, positioned at `left: x%`, `top: y%` with `fontSize: size` clamped `28px`–`96px`).
  - `StickerPlacementItem.tsx`: Unified pointer state machine + portaled floating drag clone.
  - `StickerPopover.tsx`: Portaled viewport-clamped dialog for renaming (`1..24` chars) and live-preview resizing (`28`–`96` range slider, auto-flushing uncommitted changes on close/unmount).
  - `TrashBinDropZone.tsx`: Fixed bottom pill (`[data-trash-bin="true"]`) shown during hold-to-trash.

## 2. Gesture State Machine (`StickerPlacementItem.tsx`)
All pointer interactions start in `handlePointerDown` (`button === 0`):
1. `idle` -> `pressed`: Starts a single `HOLD_TO_DELETE_MS` (`1000ms`) timeout and renders a CSS-animated red SVG progress ring (`holdProgressRingAnim`).
2. **Short Click**: `pointerup` while still `pressed` with movement `< 5px` -> cancels timer and toggles `StickerPopover`.
3. **Move Drag (`dragging_move`)**: Movement `>= 5px` before `1000ms` -> cancels hold timer, portals floating emoji under cursor, highlights `[data-date]` drop targets, and calls `onMoveSticker` on `pointerup` (snaps back if dropped outside `[data-date]`).
4. **Hold-to-Trash (`dragging_delete`)**: Stationary for `1000ms` -> transitions to `dragging_delete`, reveals `TrashBinDropZone`, checks bounding box with `16px` padding (`elementsFromPoint` fallback in JSDOM), and calls `onDeletePlacement` on `pointerup` over the bin.

## 3. Testing Sticker Gestures (`StickerGestures.test.tsx`)
- Use `vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })` and `vi.advanceTimersByTime(HOLD_TO_DELETE_MS)` to test hold-to-trash deterministically.
- Stub `document.elementsFromPoint` in JSDOM to simulate hovering over `[data-date]` cells or `[data-trash-bin="true"]`.
