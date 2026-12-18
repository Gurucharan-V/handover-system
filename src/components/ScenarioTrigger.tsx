'use client';

import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';

export function ScenarioTrigger() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState<string | null>(null);

  const triggerScenario = async (scenario: 'a' | 'b' | 'c') => {
    setLoading(scenario);
    try {
      const res = await fetch('/api/scenarios', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scenario, userId: user?.id }),
      });
      if (res.ok) {
        const data = await res.json();
        alert(data.message);
      }
    } catch (err) {
      alert('Failed to trigger scenario');
    } finally {
      setLoading(null);
    }
  };

  if (!user || !['CHARGE_NURSE', 'DOCTOR', 'NURSE'].includes(user.role)) {
    return null;
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="px-3 py-1.5 bg-purple-50 text-purple-700 rounded-lg text-sm font-medium hover:bg-purple-100 flex items-center gap-2"
        aria-expanded={open}
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
        Trigger Scenario
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-72 bg-white rounded-xl border border-gray-200 shadow-lg py-2 z-50">
          <div className="px-4 py-2 border-b border-gray-100">
            <h3 className="text-sm font-semibold text-gray-900">Demo Scenarios</h3>
          </div>
          <button
            onClick={() => triggerScenario('a')}
            disabled={loading === 'a'}
            className="w-full px-4 py-3 text-left hover:bg-gray-50 transition-colors border-b border-gray-100 last:border-0"
          >
            <div className="font-medium text-gray-900">A) Critical K+ at 02:10</div>
            <div className="text-sm text-gray-500">Critical potassium result arrives, no one acknowledges → escalates to Senior Resident → RRT</div>
            {loading === 'a' && <div className="text-xs text-blue-600">Triggering...</div>}
          </button>
          <button
            onClick={() => triggerScenario('b')}
            disabled={loading === 'b'}
            className="w-full px-4 py-3 text-left hover:bg-gray-50 transition-colors border-b border-gray-100 last:border-0"
          >
            <div className="font-medium text-gray-900">B) Doctor never accepts</div>
            <div className="text-sm text-gray-500">Incoming doctor doesn't accept patient → charge nurse alerted after timeout</div>
            {loading === 'b' && <div className="text-xs text-blue-600">Triggering...</div>}
          </button>
          <button
            onClick={() => triggerScenario('c')}
            disabled={loading === 'c'}
            className="w-full px-4 py-3 text-left hover:bg-gray-50 transition-colors"
          >
            <div className="font-medium text-gray-900">C) NEWS2 rises 2→7</div>
            <div className="text-sm text-gray-500">Patient's NEWS2 deteriorates over 3 hours → moves to top of risk list</div>
            {loading === 'c' && <div className="text-xs text-blue-600">Triggering...</div>}
          </button>
        </div>
      )}

      {/* Click outside to close */}
      {open && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setOpen(false)}
          aria-hidden="true"
        />
      )}
    </div>
  );
}