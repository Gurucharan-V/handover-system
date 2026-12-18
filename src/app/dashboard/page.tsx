'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { News2Badge } from '@/components/News2Badge';
import { FlagBadges } from '@/components/FlagBadges';
import Link from 'next/link';

interface PatientData {
  id: string;
  name: string;
  bed: string;
  age: number;
  diagnosis: string;
  admittedAt: string;
  ownership: any;
  latestObservation: any;
  news2: {
    score: number;
    breakdown: any;
    riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
    trend: 'improving' | 'stable' | 'deteriorating';
  };
  flags: {
    criticalLabs: number;
    urgentOrders: number;
    overdueMeds: number;
    openTasks: number;
    unackedAlerts: number;
  };
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [patients, setPatients] = useState<PatientData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'pending' | 'high-risk'>('all');

  useEffect(() => {
    async function fetchPatients() {
      try {
        const res = await fetch(`/api/patients?userId=${user?.id}&role=${user?.role}`);
        if (!res.ok) throw new Error('Failed to fetch patients');
        const data = await res.json();
        setPatients(data.patients);
      } catch (err) {
        setError('Failed to load patients');
      } finally {
        setLoading(false);
      }
    }
    if (user) fetchPatients();
  }, [user?.id, user?.role]);

  const filteredPatients = patients.filter(p => {
    if (filter === 'pending') return p.ownership?.myStatus === 'PENDING';
    if (filter === 'high-risk') return p.news2.score >= 5;
    return true;
  });

  const pendingCount = patients.filter(p => p.ownership?.myStatus === 'PENDING').length;
  const highRiskCount = patients.filter(p => p.news2.score >= 5).length;
  const totalUnackedAlerts = patients.reduce((sum, p) => sum + p.flags.unackedAlerts, 0);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-8">
      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Header stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="text-sm text-gray-500">Total Patients</div>
            <div className="text-3xl font-bold text-gray-900">{patients.length}</div>
          </div>
          <div className="bg-white rounded-xl border border-amber-200 p-4">
            <div className="text-sm text-gray-500">Pending Handovers</div>
            <div className="text-3xl font-bold text-amber-700">{pendingCount}</div>
          </div>
          <div className="bg-white rounded-xl border border-red-200 p-4">
            <div className="text-sm text-gray-500">High Risk (NEWS2 ≥5)</div>
            <div className="text-3xl font-bold text-red-700">{highRiskCount}</div>
          </div>
          <div className="bg-white rounded-xl border border-purple-200 p-4">
            <div className="text-sm text-gray-500">Unacknowledged Alerts</div>
            <div className="text-3xl font-bold text-purple-700">{totalUnackedAlerts}</div>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-2 mb-6">
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              filter === 'all'
                ? 'bg-blue-50 text-blue-700'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            All Patients ({patients.length})
          </button>
          <button
            onClick={() => setFilter('pending')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              filter === 'pending'
                ? 'bg-amber-50 text-amber-700'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            Pending Handovers ({pendingCount})
          </button>
          <button
            onClick={() => setFilter('high-risk')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              filter === 'high-risk'
                ? 'bg-red-50 text-red-700'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            High Risk ({highRiskCount})
          </button>
        </div>

        {/* Patient grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredPatients.map(patient => (
            <Link
              key={patient.id}
              href={`/patient/${patient.id}`}
              className="block overflow-hidden bg-white rounded-xl border border-gray-200 hover:border-gray-300 hover:shadow-md transition-all p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
                <div className="min-w-0">
                  <h3 className="font-semibold text-gray-900 truncate">{patient.name}</h3>
                  <div className="text-sm text-gray-500 flex items-center gap-2 mt-0.5 whitespace-nowrap">
                    <span>Bed <span className="font-medium">{patient.bed}</span></span>
                    <span>|</span>
                    <span>Age <span className="font-medium">{patient.age}</span></span>
                  </div>
                </div>
                <News2Badge
                  score={patient.news2.score}
                  riskLevel={patient.news2.riskLevel}
                  trend={patient.news2.trend}
                  compact
                />
              </div>

              <div className="text-sm text-gray-500 mb-3">{patient.diagnosis}</div>

              {/* Ownership */}
              {patient.ownership && (
                <div className="mb-3 p-2 rounded-lg bg-gray-50 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ${
                      patient.ownership.myStatus === 'PENDING'
                        ? 'bg-amber-100 text-amber-800'
                        : patient.ownership.myStatus === 'ACCEPTED'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-gray-100 text-gray-600'
                    }`}>
                      {patient.ownership.myStatus === 'PENDING' ? '⏳ Pending' : patient.ownership.myStatus === 'ACCEPTED' ? '✓ Accepted' : 'Not yours'}
                    </span>
                    {patient.ownership.doctorName && (
                      <span className="text-gray-600">{patient.ownership.doctorName}</span>
                    )}
                    {patient.ownership.nurseName && (
                      <span className="text-gray-600">{patient.ownership.nurseName}</span>
                    )}
                  </div>
                </div>
              )}

              {/* Flags */}
              <FlagBadges
                criticalLabs={patient.flags.criticalLabs}
                urgentOrders={patient.flags.urgentOrders}
                overdueMeds={patient.flags.overdueMeds}
                openTasks={patient.flags.openTasks}
                unackedAlerts={patient.flags.unackedAlerts}
              />

              {/* Latest obs time */}
              {patient.latestObservation && (
                <div className="mt-3 pt-3 border-t border-gray-100 text-xs text-gray-400">
                  Last obs: {new Date(patient.latestObservation.time).toLocaleTimeString()}
                </div>
              )}
            </Link>
          ))}

          {filteredPatients.length === 0 && (
            <div className="col-span-full text-center py-12 text-gray-500">
              No patients match the current filter
            </div>
          )}
        </div>
      </div>
    </div>
  );
}