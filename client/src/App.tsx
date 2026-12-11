import { useState, useEffect } from 'react';
import { Calendar, Smile, Users } from 'lucide-react';

export default function App() {
  const [serverStatus, setServerStatus] = useState<string>('Checking backend...');

  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json())
      .then((data) => {
        if (data.status === 'ok') {
          setServerStatus('Connected to backend');
        } else {
          setServerStatus('Backend returned unexpected status');
        }
      })
      .catch(() => {
        setServerStatus('Backend offline or not reachable');
      });
  }, []);

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-slate-200 bg-white shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <span className="text-2xl" role="img" aria-label="Family">👨‍👩‍👧‍👦</span>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">Quality Time</h1>
          </div>
          <div className="flex items-center space-x-2 text-sm text-slate-500">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
            <span>{serverStatus}</span>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 bg-white rounded-xl shadow-xs border border-slate-200 flex flex-col items-center text-center">
            <Calendar className="w-10 h-10 text-indigo-500 mb-3" />
            <h2 className="text-lg font-semibold text-slate-800">Shared Calendars</h2>
            <p className="mt-2 text-sm text-slate-500">
              Sync Google Calendars across family members with custom color coding and visibility toggles.
            </p>
          </div>

          <div className="p-6 bg-white rounded-xl shadow-xs border border-slate-200 flex flex-col items-center text-center">
            <Smile className="w-10 h-10 text-amber-500 mb-3" />
            <h2 className="text-lg font-semibold text-slate-800">Emoji Stickers</h2>
            <p className="mt-2 text-sm text-slate-500">
              Create custom stickers like 🍕 Pizza Night and place them on dates or events.
            </p>
          </div>

          <div className="p-6 bg-white rounded-xl shadow-xs border border-slate-200 flex flex-col items-center text-center">
            <Users className="w-10 h-10 text-emerald-500 mb-3" />
            <h2 className="text-lg font-semibold text-slate-800">Family Groups</h2>
            <p className="mt-2 text-sm text-slate-500">
              Invite family members with quick share links and coordinate schedules seamlessly.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
