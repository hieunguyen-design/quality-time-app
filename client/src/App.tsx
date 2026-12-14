import { useState, useMemo, useEffect, useCallback } from 'react';
import {
  CalendarEvent,
  ConnectedCalendar,
  FamilyMemberDetail,
  Sticker,
  StickerPlacement
} from '@quality-time/shared';
import {
  mockFamily,
  mockFamilyMembers,
  mockConnectedCalendars,
  mockEvents,
  calendarService
} from './mock/calendarData';
import {
  fetchStickers,
  createSticker,
  deleteSticker,
  fetchStickerPlacements,
  createStickerPlacement,
  updateStickerPlacement,
  deleteStickerPlacement
} from './api/stickerApi';
import { CalendarHeader, CalendarViewType } from './components/CalendarHeader';
import { Sidebar } from './components/Sidebar';
import { StickerPanel } from './components/StickerPanel';
import { MonthView } from './views/MonthView';
import { WeekView } from './views/WeekView';
import { EventModal } from './components/EventModal';
import { TrashBinDropZone } from './components/TrashBinDropZone';
import { addMonths, addWeeks } from './utils/dateUtils';
import { MousePointerClick } from 'lucide-react';

export default function App() {
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [view, setView] = useState<CalendarViewType>('month');
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [lastSynced, setLastSynced] = useState<Date>(new Date());

  // Stickers state
  const [stickers, setStickers] = useState<Sticker[]>([]);
  const [placements, setPlacements] = useState<StickerPlacement[]>([]);
  const [selectedSticker, setSelectedSticker] = useState<Sticker | null>(null);
  const [isStickersOpen, setIsStickersOpen] = useState<boolean>(true);
  const [trashState, setTrashState] = useState<{ visible: boolean; isHovered: boolean }>({
    visible: false,
    isHovered: false
  });

  // Family, Members, Calendars & Events loaded from isolated mock adapter
  const [family] = useState(mockFamily);
  const [members] = useState<FamilyMemberDetail[]>(mockFamilyMembers);
  const [calendars] = useState<ConnectedCalendar[]>(mockConnectedCalendars);
  const [events, setEvents] = useState<CalendarEvent[]>(mockEvents);

  // Set of calendar IDs currently visible
  const [visibleCalendarIds, setVisibleCalendarIds] = useState<Set<string>>(
    () => new Set(mockConnectedCalendars.map((cal) => cal.id))
  );

  // Load stickers and placements from backend on mount
  const loadStickersData = useCallback(async () => {
    try {
      const [fetchedStickers, fetchedPlacements] = await Promise.all([
        fetchStickers(),
        fetchStickerPlacements()
      ]);
      setStickers(fetchedStickers);
      setPlacements(fetchedPlacements);
    } catch (err) {
      console.warn('[Stickers] Could not load stickers from server:', err);
    }
  }, []);

  useEffect(() => {
    loadStickersData();
  }, [loadStickersData]);

  // Navigation handlers
  const handlePrev = () => {
    setCurrentDate((prev) => (view === 'month' ? addMonths(prev, -1) : addWeeks(prev, -1)));
  };

  const handleNext = () => {
    setCurrentDate((prev) => (view === 'month' ? addMonths(prev, 1) : addWeeks(prev, 1)));
  };

  const handleToday = () => {
    setCurrentDate(new Date());
  };

  // Calendar visibility toggles
  const handleToggleCalendar = (calendarId: string) => {
    setVisibleCalendarIds((prev) => {
      const next = new Set(prev);
      if (next.has(calendarId)) {
        next.delete(calendarId);
      } else {
        next.add(calendarId);
      }
      return next;
    });
  };

  const handleToggleMember = (userId: string) => {
    const memberCalIds = calendars
      .filter((cal) => cal.ownerUserId === userId)
      .map((cal) => cal.id);

    const allMemberVisible = memberCalIds.every((id) => visibleCalendarIds.has(id));

    setVisibleCalendarIds((prev) => {
      const next = new Set(prev);
      if (allMemberVisible) {
        // Hide all for this member
        memberCalIds.forEach((id) => next.delete(id));
      } else {
        // Show all for this member
        memberCalIds.forEach((id) => next.add(id));
      }
      return next;
    });
  };

  const handleSelectAll = () => {
    setVisibleCalendarIds(new Set(calendars.map((cal) => cal.id)));
  };

  const handleHideAll = () => {
    setVisibleCalendarIds(new Set());
  };

  // Sync refresh handler
  const handleRefreshSync = async () => {
    setIsSyncing(true);
    try {
      const freshEvents = await calendarService.getEvents();
      setEvents(freshEvents);
      await loadStickersData();
      setLastSynced(new Date());
    } finally {
      setTimeout(() => setIsSyncing(false), 500);
    }
  };

  // Sticker actions
  const handleCreateSticker = async (emoji: string, name: string) => {
    const newSticker = await createSticker(emoji, name);
    setStickers((prev) => [newSticker, ...prev]);
    setSelectedSticker(newSticker); // Automatically select so user can stamp immediately
  };

  const handleDeleteSticker = async (stickerId: string) => {
    await deleteSticker(stickerId);
    setStickers((prev) => prev.filter((s) => s.id !== stickerId));
    setPlacements((prev) => prev.filter((p) => p.stickerId !== stickerId));
    if (selectedSticker?.id === stickerId) {
      setSelectedSticker(null);
    }
  };

  // Click-to-place sticker on a date cell (in MonthView: 50, 50; in WeekView: clicked x, y)
  const handlePlaceSticker = async (dateString: string, x = 50, y = 50) => {
    if (!selectedSticker) return;

    try {
      const placement = await createStickerPlacement({
        stickerId: selectedSticker.id,
        date: dateString,
        x,
        y
      });
      setPlacements((prev) => [...prev, placement]);
    } catch (err) {
      console.error('Failed to place sticker:', err);
    }
  };

  // Move drag handler: optimistic update with rollback on failure
  const handleMoveSticker = async (
    id: string,
    updates: { date: string; x?: number; y?: number }
  ) => {
    const previous = placements;
    setPlacements((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...updates } : p))
    );

    try {
      await updateStickerPlacement(id, updates);
    } catch (err) {
      console.error('Failed to move sticker placement:', err);
      setPlacements(previous); // Rollback
    }
  };

  // Rename sticker placement: optimistic update with rollback on failure
  const handleRenamePlacement = async (id: string, newName: string) => {
    const previous = placements;
    setPlacements((prev) =>
      prev.map((p) => (p.id === id ? { ...p, name: newName } : p))
    );

    try {
      await updateStickerPlacement(id, { name: newName });
    } catch (err) {
      console.error('Failed to rename sticker placement:', err);
      setPlacements(previous); // Rollback
      throw err;
    }
  };

  // Delete placement: optimistic removal with rollback on failure
  const handleDeletePlacement = async (id: string) => {
    const previous = placements;
    setPlacements((prev) => prev.filter((p) => p.id !== id));

    try {
      await deleteStickerPlacement(id);
    } catch (err) {
      console.error('Failed to remove sticker placement:', err);
      setPlacements(previous); // Rollback
      throw err;
    }
  };

  const handleTrashStateChange = (visible: boolean, isHovered: boolean) => {
    setTrashState({ visible, isHovered });
  };

  // Filter events based on visible calendars
  const filteredEvents = useMemo(() => {
    return events.filter((evt) => visibleCalendarIds.has(evt.calendarId));
  }, [events, visibleCalendarIds]);

  return (
    <div className="h-screen w-screen flex flex-col bg-slate-50 text-slate-900 overflow-hidden font-sans">
      {/* Top Header */}
      <CalendarHeader
        currentDate={currentDate}
        view={view}
        onViewChange={setView}
        onPrev={handlePrev}
        onNext={handleNext}
        onToday={handleToday}
        onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
        isSidebarOpen={isSidebarOpen}
        onRefreshSync={handleRefreshSync}
        isSyncing={isSyncing}
        onToggleStickers={() => setIsStickersOpen((prev) => !prev)}
        isStickersOpen={isStickersOpen}
        selectedSticker={selectedSticker}
        stickerCount={stickers.length}
      />

      {/* Active Sticker Placement Alert Bar */}
      {selectedSticker && (
        <div className="bg-amber-500 text-white px-4 py-2 text-xs font-semibold flex items-center justify-between shadow-xs z-20">
          <div className="flex items-center space-x-2">
            <MousePointerClick className="w-4 h-4 animate-bounce" />
            <span>
              Click on any date to place <strong className="underline">{selectedSticker.emoji} {selectedSticker.name}</strong>
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSelectedSticker(null)}
            className="text-white hover:text-amber-100 bg-amber-600/70 hover:bg-amber-600 px-2 py-0.5 rounded text-[11px] transition-colors"
          >
            Cancel Placement
          </button>
        </div>
      )}

      {/* Main Workspace (Sidebar + Calendar View + Stickers Panel) */}
      <div className="flex-1 flex overflow-hidden relative">
        <Sidebar
          family={family}
          members={members}
          calendars={calendars}
          visibleCalendarIds={visibleCalendarIds}
          onToggleCalendar={handleToggleCalendar}
          onToggleMember={handleToggleMember}
          onSelectAll={handleSelectAll}
          onHideAll={handleHideAll}
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
          lastSynced={lastSynced}
        />

        <main className="flex-1 flex flex-col overflow-hidden bg-white">
          {view === 'month' ? (
            <MonthView
              currentDate={currentDate}
              events={filteredEvents}
              calendars={calendars}
              placements={placements}
              selectedSticker={selectedSticker}
              onSelectEvent={setSelectedEvent}
              onPlaceSticker={handlePlaceSticker}
              onMoveSticker={handleMoveSticker}
              onRenameSticker={handleRenamePlacement}
              onDeletePlacement={handleDeletePlacement}
              onTrashStateChange={handleTrashStateChange}
            />
          ) : (
            <WeekView
              currentDate={currentDate}
              events={filteredEvents}
              calendars={calendars}
              placements={placements}
              selectedSticker={selectedSticker}
              onSelectEvent={setSelectedEvent}
              onPlaceSticker={handlePlaceSticker}
              onMoveSticker={handleMoveSticker}
              onRenameSticker={handleRenamePlacement}
              onDeletePlacement={handleDeletePlacement}
              onTrashStateChange={handleTrashStateChange}
            />
          )}
        </main>

        {/* Collapsible Reusable Stickers Panel */}
        <StickerPanel
          stickers={stickers}
          selectedSticker={selectedSticker}
          onSelectSticker={setSelectedSticker}
          onCreateSticker={handleCreateSticker}
          onDeleteSticker={handleDeleteSticker}
          isOpen={isStickersOpen}
          onClose={() => setIsStickersOpen(false)}
        />
      </div>

      {/* Event Details Modal */}
      <EventModal
        event={selectedEvent}
        calendars={calendars}
        members={members}
        onClose={() => setSelectedEvent(null)}
      />

      {/* Fixed Trash Bin Drop Zone for Hold-to-Trash */}
      <TrashBinDropZone
        visible={trashState.visible}
        isHovered={trashState.isHovered}
      />
    </div>
  );
}
