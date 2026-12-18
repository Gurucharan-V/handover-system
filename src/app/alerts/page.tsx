'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { News2Badge } from '@/components/News2Badge';

interface AlertData {
  id: string;
  patientId: string;
  patient: { name: string; bed: string; age: number; diagnosis: string };
  type: string;
  severity: string;
  sentToId: string;
  sentAt: string;
  acknowledgedAt: string | null;
  actionNote: string | null;
  escalationLevel: string;
  closedAt: string | null;
}

export default function AlertsPage() {
  const { user } = useAuth();
  const [alerts, setAlerts] = useState<AlertData[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'unacked' | 'escalated'>('unacked');

  useEffect(() => {
    async function fetchAlerts() {
      try {
        const res = await fetch(`/api/alerts?userId=${user?.id}`);
        if (!res.ok) throw new Error('Failed to fetch alerts');
        const data = await res.json();
        setAlerts(data.alerts);
      } catch (err) {
        console.error('Failed to load alerts:', err);
      } finally {
        setLoading(false);
      }
    }
    if (user) fetchAlerts();
  }, [user?.id]);

  const filteredAlerts = alerts.filter(a => {
    if (filter === 'unacked') return !a.acknowledgedAt && !a.closedAt;
    if (filter === 'escalated') return a.escalationLevel !== 'OWNER';
    return true;
  });

  const acknowledgeAlert = async (alertId: string) => {
    try {
      const res = await fetch('/api/alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'acknowledge', alertId, actorId: user?.id }),
      });
      if (res.ok) {
        setAlerts(prev => prev.map(a => a.id === alertId ? { ...a, acknowledgedAt: new Date().toISOString() } : a));
      }
    } catch (err) {
      console.error('Failed to acknowledge:', err);
    }
  };

  const actionAlert = async (alertId: string, note: string) => {
    try {
      const res = await fetch('/api/alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'action', alertId, actorId: user?.id, actionNote: note }),
      });
      if (res.ok) {
        setAlerts(prev => prev.map(a => a.id === alertId ? { ...a, closedAt: new Date().toISOString(), actionNote: note } : a));
      }
    } catch (err) {
      console.error('Failed to action:', err);
    }
  };

  const severityColors = {
    CRITICAL: 'bg-red-50 border-red-200 text-red-800',
    HIGH: 'bg-amber-50 border-amber-200 text-amber-800',
    MEDIUM: 'bg-yellow-50 border-yellow-200 text-yellow-800',
    LOW: 'bg-green-50 border-green-200 text-green-800',
  };

  const escalationColors = {
    OWNER: 'bg-blue-50 text-blue-800',
    SENIOR_RESIDENT: 'bg-amber-50 text-amber-800',
    RRT: 'bg-red-50 text-red-800',
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const unackedCount = alerts.filter(a => !a.acknowledgedAt && !a.closedAt).length;
  const escalatedCount = alerts.filter(a => a.escalationLevel !== 'OWNER').length;

  return (
    <div className="min-h-screen pb-8">
      <div className="max-w-4xl mx-auto px-4 py-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Alerts</h1>
            <p className="text-gray-500">{user?.role}</p>
          </div>
          <div className="flex gap-2">
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${severityColors[alerts.find(a => a.severity === 'CRITICAL')?.severity as keyof typeof severityColors] || 'bg-gray-100 text-gray-600'}`}>
              {unackedCount} Unacknowledged
            </span>
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${escalationColors[alerts.find(a => a.escalationLevel === 'RRT')?.escalationLevel as keyof typeof escalationColors] || 'bg-gray-100 text-gray-600'}`}>
              {escalatedCount} Escalated
            </span>
          </div>
        </div>

        {/* Filters */}
        <div className="flex gap-2 mb-6">
          <button
            onClick={() => setFilter('unacked')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              filter === 'unacked'
                ? 'bg-red-50 text-red-700'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            Unacknowledged ({unackedCount})
          </button>
          <button
            onClick={() => setFilter('escalated')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              filter === 'escalated'
                ? 'bg-amber-50 text-amber-700'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            Escalated ({escalatedCount})
          </button>
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              filter === 'all'
                ? 'bg-blue-50 text-blue-700'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            All ({alerts.length})
          </button>
        </div>

        {/* Alert list */}
        <div className="space-y-4">
          {filteredAlerts.map(alert => (
            <div
              key={alert.id}
              className={`bg-white rounded-xl border p-4 ${severityColors[alert.severity as keyof typeof severityColors]} ${!alert.acknowledgedAt && !alert.closedAt ? 'ring-2 ring-red-200' : ''}`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-3">
                <div className="flex-1">
                  <div className="flex items-center gap-3 flex-wrap mb-2">
                    <span className="font-semibold text-gray-900">{alert.patient.name}</span>
                    <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
                      Bed {alert.patient.bed}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
                      Age {alert.patient.age}
                    </span>
                  </div>
                  <div className="text-sm text-gray-500">{alert.patient.diagnosis}</div>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${severityColors[alert.severity as keyof typeof severityColors]}`}>
                    {alert.severity}
                  </span>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${escalationColors[alert.escalationLevel as keyof typeof escalationColors]}`}>
                    {alert.escalationLevel}
                  </span>
                  <span className="px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
                    {alert.type.replace(/_/g, ' ')}
                  </span>
                </div>
              </div>

              <div className="mb-3 p-3 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-700">{alert.type === 'CRITICAL_LAB' ? 'Critical lab result' : alert.type === 'URGENT_ORDER' ? 'Urgent order' : 'Alert'}: {alert.actionNote || `${alert.severity} priority ${alert.type.replace(/_/g, ' ').toLowerCase()}`}</p>
              </div>

              <div className="flex items-center gap-2 text-sm text-gray-500 mb-3">
                <span>Sent: <span className="font-mono text-gray-700">{new Date(alert.sentAt).toLocaleString()}</span></span>
                {alert.acknowledgedAt && (
                  <span className="text-green-600">✓ Acknowledged: <span className="font-mono">{new Date(alert.acknowledgedAt).toLocaleString()}</span></span>
                )}
                {alert.closedAt && (
                  <span className="text-blue-600">✓ Action taken: <span className="font-mono">{new Date(alert.closedAt).toLocaleString()}</span></span>
                )}
              </div>

              {/* Actions */}
              <div className="flex gap-2 pt-3 border-t border-gray-200">
                {!alert.acknowledgedAt && !alert.closedAt && (
                  <button
                    onClick={() => acknowledgeAlert(alert.id)}
                    className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700"
                  >
                    Acknowledge
                  </button>
                )}

                {alert.acknowledgedAt && !alert.closedAt && (
                  <div className="flex-1 flex gap-2">
                    <input
                      type="text"
                      placeholder="Action taken note..."
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                      onKeyDown={e => e.key === 'Enter' && actionAlert(alert.id, e.currentTarget.value)}
                    />
                    <button
                      onClick={(e) => {
                        const input = e.currentTarget.parentElement?.querySelector('input') as HTMLInputElement;
                        if (input?.value) actionAlert(alert.id, input.value);
                      }}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700"
                    >
                      Action Taken
                    </button>
                  </div>
                )}

                {alert.closedAt && (
                  <div className="flex-1 flex items-center gap-2 text-sm text-gray-500">
                    <span className="text-green-600">✓ Completed</span>
                    <span className="font-mono">{alert.actionNote}</span>
                  </div>
                )}
              </div>
            </div>
          ))}

          {filteredAlerts.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              <svg className="w-12 h-12 mx-auto text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              <p>No alerts match the current filter</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}