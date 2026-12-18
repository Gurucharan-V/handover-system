'use client';

import { useClock } from '@/context/ClockContext';
import { useAuth } from '@/context/AuthContext';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ScenarioTrigger } from '@/components/ScenarioTrigger';

export function Header() {
  const { simulatedNow, addMinutes, addHours, reset } = useClock();
  const { user, logout, users } = useAuth();
  const pathname = usePathname();

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-GB', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  if (!user || pathname === '/') return null;

  return (
    <header className="sticky top-0 z-50 bg-[#FAF6F0]/95 backdrop-blur-md border-b border-[#E2D9CB] shadow-sm">
      {/* Prototype banner */}
      <div className="bg-[#FDF0EC] border-b border-[#E8C5BA] px-4 py-1.5 text-center">
        <span className="text-xs font-medium text-[#9A3B2C]">
          🔬 Prototype - synthetic data only - not for clinical use
        </span>
      </div>

      {/* Main header */}
      <div className="px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="text-lg font-semibold text-[#1C1917]">Ward Handover</h1>
          <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#FBF0ED] text-[#9A3B2C] border border-[#E8C5BA]">
            {user.staffId && <span className="font-mono font-bold">{user.staffId}</span>}
            <span>{user.name}</span>
            <span>· {user.role.replace('_', ' ')}</span>
            {user.shift && <span>· {user.shift}</span>}
          </span>
        </div>

        <div className="flex items-center gap-3">
          {/* Simulated clock */}
          <div className="hidden sm:flex flex-col items-end gap-1">
            <div className="text-right">
              <div className="text-sm text-gray-500">Simulated time</div>
              <div className="font-mono text-lg font-semibold text-gray-900">
                {formatTime(simulatedNow)}
              </div>
              <div className="text-xs text-gray-500">{formatDate(simulatedNow)}</div>
            </div>
            <div className="flex gap-1">
              <button
                onClick={() => addMinutes(5)}
                className="px-2 py-1 text-xs bg-gray-100 hover:bg-gray-200 rounded text-gray-700 font-medium"
                title="Add 5 minutes"
              >
                +5 min
              </button>
              <button
                onClick={() => addMinutes(15)}
                className="px-2 py-1 text-xs bg-gray-100 hover:bg-gray-200 rounded text-gray-700 font-medium"
                title="Add 15 minutes"
              >
                +15 min
              </button>
              <button
                onClick={() => addHours(1)}
                className="px-2 py-1 text-xs bg-gray-100 hover:bg-gray-200 rounded text-gray-700 font-medium"
                title="Add 1 hour"
              >
                +1 hr
              </button>
              <button
                onClick={reset}
                className="px-2 py-1 text-xs bg-red-50 hover:bg-red-100 rounded text-red-700 font-medium"
                title="Reset to real time"
              >
                Reset
              </button>
            </div>
          </div>

          {/* Mobile clock - compact */}
          <div className="sm:hidden flex items-center gap-2">
            <div className="font-mono text-sm font-semibold text-gray-900">
              {formatTime(simulatedNow)}
            </div>
            <button onClick={() => addMinutes(5)} className="text-xs bg-gray-100 px-2 py-1 rounded">+5m</button>
            <button onClick={() => addMinutes(15)} className="text-xs bg-gray-100 px-2 py-1 rounded">+15m</button>
            <button onClick={() => addHours(1)} className="text-xs bg-gray-100 px-2 py-1 rounded">+1h</button>
            <button onClick={reset} className="text-xs bg-red-50 px-2 py-1 rounded text-red-700">Reset</button>
          </div>

          {/* Navigation */}
          <nav className="flex gap-1">
            {user.role === 'CHARGE_NURSE' && (
              <Link
                href="/dashboard"
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  pathname === '/dashboard'
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                Ward Board
              </Link>
            )}
            {['DOCTOR', 'NURSE'].includes(user.role) && (
              <Link
                href="/my-patients"
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  pathname === '/my-patients'
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                My Patients
              </Link>
            )}
            {['SENIOR_RESIDENT', 'RRT'].includes(user.role) && (
              <Link
                href="/alerts"
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  pathname === '/alerts'
                    ? 'bg-red-50 text-red-700'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                Alerts
              </Link>
            )}
          </nav>

          {/* User menu / logout */}
          <div className="flex items-center gap-3 ml-2">
            <ScenarioTrigger />
            <span className="hidden sm:block text-sm text-gray-600">{user.name}</span>
            <button
              onClick={logout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#9A3B2C] bg-[#FBF0ED] hover:bg-[#F5DFD9] border border-[#E8C5BA] rounded-lg transition-colors"
              aria-label="Logout"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              <span>Logout</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}