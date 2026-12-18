'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { News2Badge } from '@/components/News2Badge';
import { FlagBadges } from '@/components/FlagBadges';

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
    breakdown: Record<string, number>;
    riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
    trend: 'improving' | 'stable' | 'deteriorating';
    clinicalResponse?: string;
  };
  flags: {
    criticalLabs: number;
    urgentOrders: number;
    overdueMeds: number;
    openTasks: number;
    unackedAlerts: number;
  };
  criticalValues: {
    criticalLabs: any[];
    overdueMeds: any[];
    urgentOrders: any[];
  };
}

interface SBARData {
  situation: string;
  background: string;
  assessment: string;
  recommendation: string;
}

export default function PatientPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const patientId = params.id as string;

  const [patient, setPatient] = useState<PatientData | null>(null);
  const [sbar, setSbar] = useState<SBARData | null>(null);
  const [editedSbar, setEditedSbar] = useState<SBARData>({
    situation: '',
    background: '',
    assessment: '',
    recommendation: '',
  });
  const [sbarConfirmed, setSbarConfirmed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sbarLoading, setSbarLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch patient data
  useEffect(() => {
    async function fetchPatient() {
      try {
        const res = await fetch(`/api/patients?userId=${user?.id}&role=${user?.role}`);
        if (!res.ok) throw new Error('Failed to fetch patients');
        const data = await res.json();
        const p = data.patients.find((pt: PatientData) => pt.id === patientId);
        if (p) {
          setPatient(p);
        } else {
          setError('Patient not found');
        }
      } catch (err) {
        setError('Failed to load patient');
      } finally {
        setLoading(false);
      }
    }
    if (user) fetchPatient();
  }, [patientId, user?.id, user?.role]);

  // Fetch SBAR
  useEffect(() => {
    if (!patient) return;
    async function fetchSBAR() {
      setSbarLoading(true);
      try {
        const res = await fetch(`/api/sbar/${patientId}`);
        if (!res.ok) throw new Error('Failed to fetch SBAR');
        const data = await res.json();
        setSbar(data.sbar);
        setEditedSbar(data.sbar);
      } catch (err) {
        console.error('SBAR error:', err);
      } finally {
        setSbarLoading(false);
      }
    }
    fetchSBAR();
  }, [patientId, patient]);

  const handleSbarChange = (field: keyof SBARData, value: string) => {
    setEditedSbar(prev => ({ ...prev, [field]: value }));
  };

  const handleConfirmSBAR = async () => {
    if (!patient || !user) return;
    try {
      const res = await fetch('/api/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'log',
          actorId: user.id,
          patientId: patient.id,
          type: 'SBAR_CONFIRMED',
          payload: { sbar: editedSbar },
        }),
      });
      if (res.ok) {
        setSbarConfirmed(true);
      }
    } catch (err) {
      console.error('Failed to confirm SBAR:', err);
    }
  };

  const handleAcceptPatient = async () => {
    if (!patient || !user) return;
    try {
      const res = await fetch('/api/ownership', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'accept',
          patientId: patient.id,
          userId: user.id,
          userRole: user.role,
        }),
      });
      if (res.ok) {
        router.refresh();
      }
    } catch (err) {
      console.error('Failed to accept patient:', err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error || !patient) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-2">Error</h1>
          <p className="text-gray-500">{error || 'Patient not found'}</p>
          <button
            onClick={() => router.back()}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  const ownership = patient.ownership;
  const isPending = ownership?.myStatus === 'PENDING';
  const isAccepted = ownership?.myStatus === 'ACCEPTED';
  const canAccept = isPending && sbarConfirmed;

  const riskLevelColors = {
    LOW: 'bg-green-100 text-green-800',
    MEDIUM: 'bg-amber-100 text-amber-800',
    HIGH: 'bg-red-100 text-red-800',
  };

  return (
    <div className="min-h-screen pb-8">
      <div className="max-w-4xl mx-auto px-4 py-6">
        {/* Patient header */}
        <div className="mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{patient.name}</h1>
              <div className="flex items-center gap-4 text-sm text-gray-500 mt-1">
                <span>Bed <span className="font-medium">{patient.bed}</span></span>
                <span>Age <span className="font-medium">{patient.age}</span></span>
                <span>{patient.diagnosis}</span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <News2Badge
                score={patient.news2.score}
                riskLevel={patient.news2.riskLevel}
                trend={patient.news2.trend}
              />
            </div>
          </div>

          {/* Ownership status */}
          {ownership && (
            <div className={`p-3 rounded-lg border ${isPending ? 'bg-amber-50 border-amber-200' : 'bg-green-50 border-green-200'}`}>
              <div className="flex items-center gap-3">
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${isPending ? 'bg-amber-100 text-amber-800' : 'bg-green-100 text-green-800'}`}>
                  {isPending ? 'Pending Handover' : isAccepted ? 'Accepted' : 'Not Your Patient'}
                </span>
                <div className="text-sm text-gray-600">
                  Dr: <span className="font-medium">{ownership.doctorName || 'Unassigned'}</span>
                  {ownership.doctorId === user?.id && <span className="ml-1 px-1.5 py-0.5 rounded text-xs bg-blue-100 text-blue-700">(You)</span>}
                  {' | '}
                  RN: <span className="font-medium">{ownership.nurseName || 'Unassigned'}</span>
                  {ownership.nurseId === user?.id && <span className="ml-1 px-1.5 py-0.5 rounded text-xs bg-blue-100 text-blue-700">(You)</span>}
                </div>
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
        </div>

        {/* Main content grid */}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Left column - Clinical data & SBAR */}
          <div className="lg:col-span-2 space-y-6">
            {/* Latest vitals */}
            {patient.latestObservation && (
              <div className="bg-white rounded-xl border border-gray-200 p-4">
                <h2 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  Latest Observations
                  <span className="text-xs text-gray-500 font-normal">
                    {new Date(patient.latestObservation.time).toLocaleString()}
                  </span>
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                  <div><span className="text-gray-500">RR</span> <span className="font-medium ml-1">{patient.latestObservation.rr}</span></div>
                  <div><span className="text-gray-500">SpO₂</span> <span className="font-medium ml-1">{patient.latestObservation.spo2}%</span> {patient.latestObservation.onOxygen && <span className="text-xs text-blue-600 ml-1">(O₂)</span>}</div>
                  <div><span className="text-gray-500">Temp</span> <span className="font-medium ml-1">{patient.latestObservation.temp}°C</span></div>
                  <div><span className="text-gray-500">BP</span> <span className="font-medium ml-1">{patient.latestObservation.systolicBP}/?</span></div>
                  <div><span className="text-gray-500">HR</span> <span className="font-medium ml-1">{patient.latestObservation.hr}</span></div>
                  <div><span className="text-gray-500">Consciousness</span> <span className="font-medium ml-1">{patient.latestObservation.consciousness}</span></div>
                </div>
              </div>
            )}

            {/* SBAR Section */}
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                  <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                  </svg>
                  SBAR Handover Draft
                </h2>
                {isPending && !sbarConfirmed && (
                  <span className="px-2 py-1 text-xs font-medium bg-amber-100 text-amber-800 rounded">
                    Confirm SBAR to enable acceptance
                  </span>
                )}
                {sbarConfirmed && (
                  <span className="px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded">
                    SBAR Confirmed
                  </span>
                )}
              </div>

              {sbarLoading ? (
                <div className="space-y-4">
                  {[1, 2, 3, 4].map(i => (
                    <div key={i} className="h-8 bg-gray-100 rounded animate-pulse"></div>
                  ))}
                </div>
              ) : (
                <>
                  <div className="grid md:grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-1 uppercase tracking-wide">Situation</label>
                      <textarea
                        value={editedSbar.situation}
                        onChange={e => handleSbarChange('situation', e.target.value)}
                        className="w-full min-h-[80px] p-3 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        rows={3}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-1 uppercase tracking-wide">Background</label>
                      <textarea
                        value={editedSbar.background}
                        onChange={e => handleSbarChange('background', e.target.value)}
                        className="w-full min-h-[80px] p-3 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        rows={3}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-1 uppercase tracking-wide">Assessment</label>
                      <textarea
                        value={editedSbar.assessment}
                        onChange={e => handleSbarChange('assessment', e.target.value)}
                        className="w-full min-h-[80px] p-3 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        rows={3}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-1 uppercase tracking-wide">Recommendation</label>
                      <textarea
                        value={editedSbar.recommendation}
                        onChange={e => handleSbarChange('recommendation', e.target.value)}
                        className="w-full min-h-[80px] p-3 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        rows={3}
                      />
                    </div>
                  </div>

                  <div className="flex gap-3 pt-4 border-t border-gray-200">
                    <button
                      onClick={handleConfirmSBAR}
                      disabled={sbarConfirmed}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {sbarConfirmed ? 'SBAR Confirmed ✓' : 'Confirm SBAR'}
                    </button>
                    {isPending && canAccept && (
                      <button
                        onClick={handleAcceptPatient}
                        className="px-4 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700"
                      >
                        Accept Patient
                      </button>
                    )}
                    {isPending && !canAccept && !sbarConfirmed && (
                      <button
                        disabled
                        className="px-4 py-2 bg-gray-200 text-gray-500 rounded-lg font-medium cursor-not-allowed"
                      >
                        Accept Patient (Confirm SBAR first)
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Critical Values Panel */}
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <h2 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
                <svg className="w-5 h-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                Critical Values (from database)
              </h2>
              <div className="space-y-4">
                {/* Critical Labs */}
                {patient.criticalValues.criticalLabs.length > 0 ? (
                  <div>
                    <h3 className="text-sm font-medium text-red-700 mb-2">Critical Lab Results</h3>
                    <div className="space-y-2">
                      {patient.criticalValues.criticalLabs.map((lab: any, i: number) => (
                        <div key={i} className="p-3 bg-red-50 border border-red-200 rounded-lg">
                          <div className="flex justify-between items-start">
                            <div>
                              <div className="font-medium text-red-800">{lab.test}</div>
                              <div className="text-sm text-red-700">
                                <span className="font-mono text-lg">{lab.value}</span> {lab.unit}
                                <span className="text-gray-500 ml-2">(ref: {lab.refRange})</span>
                              </div>
                            </div>
                            <div className="text-xs text-red-600 font-mono">
                              {new Date(lab.time).toLocaleString()}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="p-3 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm">
                    No critical lab results
                  </div>
                )}

                {/* Overdue Meds */}
                {patient.criticalValues.overdueMeds.length > 0 ? (
                  <div>
                    <h3 className="text-sm font-medium text-orange-700 mb-2">Overdue Medications</h3>
                    <div className="space-y-2">
                      {patient.criticalValues.overdueMeds.map((med: any, i: number) => (
                        <div key={i} className="p-3 bg-orange-50 border border-orange-200 rounded-lg flex justify-between items-center">
                          <div className="font-medium text-orange-800">{med.drug}</div>
                          <div className="text-xs text-orange-600 font-mono">
                            Due: {new Date(med.dueAt).toLocaleTimeString()}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="p-3 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm">
                    No overdue medications
                  </div>
                )}

                {/* Urgent Orders */}
                {patient.criticalValues.urgentOrders.length > 0 ? (
                  <div>
                    <h3 className="text-sm font-medium text-amber-700 mb-2">Urgent Orders</h3>
                    <div className="space-y-2">
                      {patient.criticalValues.urgentOrders.map((order: any, i: number) => (
                        <div key={i} className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                          <div className="flex justify-between items-start">
                            <div className="font-medium text-amber-800">{order.text}</div>
                            <span className="px-2 py-0.5 rounded text-xs font-medium bg-amber-200 text-amber-800">
                              {order.urgency}
                            </span>
                          </div>
                          <div className="text-xs text-amber-600 font-mono mt-1">
                            Due: {new Date(order.dueAt).toLocaleString()}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="p-3 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm">
                    No urgent orders
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right column - NEWS2 breakdown & actions */}
          <div className="space-y-6">
            {/* NEWS2 Breakdown */}
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <h2 className="text-lg font-semibold text-gray-900 mb-3">NEWS2 Breakdown</h2>
              <div className="space-y-2">
                {Object.entries(patient.news2.breakdown).map(([key, value]) => (
                  <div key={key} className="flex justify-between items-center py-2 border-b border-gray-100 last:border-0">
                    <span className="text-sm text-gray-600 capitalize">{key === 'rr' ? 'Respiratory Rate' : key === 'spo2' ? 'SpO₂' : key === 'bp' ? 'Systolic BP' : key === 'hr' ? 'Heart Rate' : key === 'consciousness' ? 'Consciousness' : 'Temperature'}</span>
                    <span className={`font-bold text-lg ${value >= 3 ? 'text-red-600' : value >= 2 ? 'text-amber-600' : value >= 1 ? 'text-yellow-600' : 'text-green-600'}`}>
                      {value}
                    </span>
                  </div>
                ))}
                <div className="pt-2 border-t border-gray-200 flex justify-between items-center">
                  <span className="font-medium text-gray-900">Total</span>
                  <span className={`font-bold text-xl ${patient.news2.score >= 7 ? 'text-red-600' : patient.news2.score >= 5 ? 'text-amber-600' : patient.news2.score >= 3 ? 'text-yellow-600' : 'text-green-600'}`}>
                    {patient.news2.score}
                  </span>
                </div>
              </div>
              <div className="mt-3 p-3 rounded-lg bg-gray-50 text-sm text-gray-600">
                {patient.news2.riskLevel === 'HIGH' && '🔴 '}
                {patient.news2.riskLevel === 'MEDIUM' && '🟡 '}
                {patient.news2.riskLevel === 'LOW' && '🟢 '}
                <span className="font-medium capitalize">{patient.news2.riskLevel.toLowerCase()} risk</span>{patient.news2.clinicalResponse ? ` — ${patient.news2.clinicalResponse}` : ''}
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <h2 className="text-lg font-semibold text-gray-900 mb-3">Quick Actions</h2>
              <div className="space-y-2">
                <button className="w-full px-4 py-3 border border-gray-200 rounded-lg text-left hover:bg-gray-50 transition-colors flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                    <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                    </svg>
                  </div>
                  <div>
                    <div className="font-medium text-gray-900">Add Observation</div>
                    <div className="text-sm text-gray-500">Record new vital signs</div>
                  </div>
                </button>
                <button className="w-full px-4 py-3 border border-gray-200 rounded-lg text-left hover:bg-gray-50 transition-colors flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                    <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                    </svg>
                  </div>
                  <div>
                    <div className="font-medium text-gray-900">Add Task</div>
                    <div className="text-sm text-gray-500">Create a follow-up task</div>
                  </div>
                </button>
                <button className="w-full px-4 py-3 border border-gray-200 rounded-lg text-left hover:bg-gray-50 transition-colors flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center">
                    <svg className="w-5 h-5 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                    </svg>
                  </div>
                  <div>
                    <div className="font-medium text-gray-900">Escalate</div>
                    <div className="text-sm text-gray-500">Call senior / RRT</div>
                  </div>
                </button>
              </div>
            </div>

            {/* Timeline link */}
            <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
              <a
                href={`/patient/${patient.id}/timeline`}
                className="inline-flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                View Incident Timeline & Replay
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}