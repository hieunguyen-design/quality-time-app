import React from 'react';
import {
  X,
  Users,
  Eye,
  EyeOff,
  Copy,
  Check
} from 'lucide-react';
import {
  Family,
  FamilyMemberDetail,
  ConnectedCalendar
} from '@quality-time/shared';

interface SidebarProps {
  family: Family;
  members: FamilyMemberDetail[];
  calendars: ConnectedCalendar[];
  visibleCalendarIds: Set<string>;
  onToggleCalendar: (calendarId: string) => void;
  onToggleMember: (userId: string) => void;
  onSelectAll: () => void;
  onHideAll: () => void;
  isOpen: boolean;
  onClose: () => void;
  lastSynced: Date;
}

export const Sidebar: React.FC<SidebarProps> = ({
  family,
  members,
  calendars,
  visibleCalendarIds,
  onToggleCalendar,
  onToggleMember,
  onSelectAll,
  onHideAll,
  isOpen,
  onClose,
  lastSynced
}) => {
  const [copiedInvite, setCopiedInvite] = React.useState(false);

  const handleCopyInvite = () => {
    navigator.clipboard?.writeText(family.inviteCode);
    setCopiedInvite(true);
    setTimeout(() => setCopiedInvite(false), 2000);
  };

  const formattedLastSynced = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  }).format(lastSynced);

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 z-40 md:hidden backdrop-blur-xs transition-opacity"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Sidebar container */}
      <aside
        className={`fixed md:static inset-y-0 left-0 z-50 w-72 sm:w-80 bg-white border-r border-slate-200 flex flex-col transform transition-transform duration-200 ease-in-out md:translate-x-0 ${
          isOpen ? 'translate-x-0 shadow-xl md:shadow-none' : '-translate-x-full md:translate-x-0'
        }`}
      >
        {/* Family Header */}
        <div className="p-4 border-b border-slate-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2.5">
              <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 font-bold">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 tracking-tight">
                  {family.name}
                </h2>
                <div className="flex items-center space-x-1.5 mt-0.5">
                  <span className="text-xs text-slate-500 font-mono">
                    Code: {family.inviteCode}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyInvite}
                    className="text-slate-400 hover:text-slate-600 transition-colors p-0.5 rounded"
                    title="Copy Invite Code"
                    aria-label="Copy family invite code"
                  >
                    {copiedInvite ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Mobile close button */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close sidebar"
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 md:hidden transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Visibility Filter Controls */}
        <div className="px-4 py-3 bg-slate-50/80 border-b border-slate-200 flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
            Family Calendars
          </span>
          <div className="flex items-center space-x-2 text-xs">
            <button
              type="button"
              onClick={onSelectAll}
              className="text-indigo-600 hover:text-indigo-800 font-medium transition-colors"
            >
              Show all
            </button>
            <span className="text-slate-300">|</span>
            <button
              type="button"
              onClick={onHideAll}
              className="text-slate-500 hover:text-slate-700 font-medium transition-colors"
            >
              Hide all
            </button>
          </div>
        </div>

        {/* Member and Calendar List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {members.map((member) => {
            const memberCalendars = calendars.filter(
              (cal) => cal.ownerUserId === member.userId
            );
            const totalMemberCals = memberCalendars.length;
            const visibleMemberCals = memberCalendars.filter((cal) =>
              visibleCalendarIds.has(cal.id)
            ).length;
            const isAllVisible = totalMemberCals > 0 && visibleMemberCals === totalMemberCals;
            const isPartiallyVisible =
              visibleMemberCals > 0 && visibleMemberCals < totalMemberCals;

            return (
              <div
                key={member.userId}
                className="bg-slate-50/60 rounded-xl p-3 border border-slate-200/80 space-y-2.5"
              >
                {/* Member Row with Color Badge & Master Toggle */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2.5 min-w-0">
                    {/* Distinct member color indicator */}
                    <span
                      className="w-3.5 h-3.5 rounded-full shrink-0 ring-2 ring-white shadow-xs"
                      style={{ backgroundColor: member.memberColor }}
                      aria-hidden="true"
                    />

                    <div className="truncate">
                      <div className="flex items-center space-x-1.5">
                        <span className="text-sm font-semibold text-slate-900 truncate">
                          {member.user.displayName}
                        </span>
                        {member.role === 'owner' && (
                          <span className="text-[10px] font-medium uppercase tracking-wider px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200/60">
                            Owner
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Toggle all calendars for this member */}
                  <button
                    type="button"
                    onClick={() => onToggleMember(member.userId)}
                    aria-label={`Toggle all calendars for ${member.user.displayName}`}
                    title={isAllVisible ? `Hide all for ${member.user.displayName}` : `Show all for ${member.user.displayName}`}
                    className="p-1 text-slate-400 hover:text-slate-700 rounded transition-colors focus-visible:ring-2 focus-visible:ring-indigo-500"
                  >
                    {isAllVisible ? (
                      <Eye className="w-4 h-4 text-indigo-600" />
                    ) : isPartiallyVisible ? (
                      <Eye className="w-4 h-4 text-amber-500" />
                    ) : (
                      <EyeOff className="w-4 h-4 text-slate-400" />
                    )}
                  </button>
                </div>

                {/* Individual Calendars list */}
                <div className="space-y-1.5 pl-5 pt-1">
                  {memberCalendars.map((cal) => {
                    const isVisible = visibleCalendarIds.has(cal.id);

                    return (
                      <label
                        key={cal.id}
                        className="flex items-center justify-between text-xs text-slate-700 hover:bg-white/80 p-1.5 rounded-md cursor-pointer transition-colors group"
                      >
                        <div className="flex items-center space-x-2 min-w-0">
                          {/* Calendar color dot */}
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: cal.color }}
                            aria-hidden="true"
                          />
                          <span className="truncate group-hover:text-slate-900">
                            {cal.title}
                          </span>
                        </div>

                        <div className="flex items-center space-x-2 shrink-0">
                          <span
                            className={`text-[9px] px-1 py-0.5 rounded font-mono ${
                              cal.accessLevel === 'read'
                                ? 'bg-slate-100 text-slate-500'
                                : 'bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            {cal.accessLevel === 'read' ? 'View' : 'Edit'}
                          </span>

                          <input
                            type="checkbox"
                            checked={isVisible}
                            onChange={() => onToggleCalendar(cal.id)}
                            aria-label={`Show ${cal.title}`}
                            className="w-3.5 h-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                          />
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Sync Footer (Per AGENTS.md requirements) */}
        <div className="p-3 bg-slate-50 border-t border-slate-200 text-xs text-slate-500 flex items-center justify-between">
          <div className="flex items-center space-x-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Synced at {formattedLastSynced}</span>
          </div>
          <span className="text-[11px] font-mono text-slate-400">Mock v1</span>
        </div>
      </aside>
    </>
  );
};
