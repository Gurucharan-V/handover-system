'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

interface AuditEvent {
  seq: number;
  time: string;
  actorId: string;
  actor: { name: string; role: string };
  patientId: string | null;
  type: string;
  payload: any;
  prevHash: string;
  hash: string;
}

interface PatientInfo {
  id: string;
  name: string;
  bed: string;
  age: number;
  diagnosis: string;
}

export default function TimelinePage() {
  const params = useParams();
  const patientId = params.id as string;

  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [patient, setPatient] = useState<PatientInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [verification, setVerification] = useState<{ valid: boolean; brokenEntry: any } | null>(null);

  useEffect(() => {
    async function fetchTimeline() {
      try {
        const [eventsRes, patientRes] = await Promise.all([
          fetch(`/api/audit?patientId=${patientId}`),
          fetch(`/api/patients?userId=charge`),
        ]);

        if (!eventsRes.ok) throw new Error('Failed to fetch timeline');
        const eventsData = await eventsRes.json();
        setEvents(eventsData.events);

        if (patientRes.ok) {
          const patientData = await patientRes.json();
          const p = patientData.patients.find((pt: PatientInfo) => pt.id === patientId);
          if (p) setPatient(p);
        }
      } catch (err) {
        setError('Failed to load timeline');
      } finally {
        setLoading(false);
      }
    }
    fetchTimeline();
  }, [patientId]);

  const verifyChain = async () => {
    try {
      const res = await fetch('/api/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'verify' }),
      });
      const data = await res.json();
      setVerification(data);
    } catch (err) {
      console.error('Verification failed:', err);
    }
  };

  const tamperLog = async () => {
    try {
      const res = await fetch('/api/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'tamper' }),
      });
      const data = await res.json();
      alert(data.message);
    } catch (err) {
      console.error('Tamper failed:', err);
    }
  };

  const exportPDF = () => {
    if (!patient) return;

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();

    // Title
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text('Incident Timeline & Replay', pageWidth / 2, 20, { align: 'center' });

    // Patient info
    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    doc.text(`Patient: ${patient.name}`, 14, 32);
    doc.text(`Bed: ${patient.bed}  |  Age: ${patient.age}  |  Diagnosis: ${patient.diagnosis}`, 14, 39);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 46);

    // Verification status
    if (verification) {
      doc.setFontSize(10);
      if (verification.valid) {
        doc.setTextColor(0, 128, 0);
        doc.text('✓ Audit chain verified - no tampering detected', 14, 53);
      } else {
        doc.setTextColor(255, 0, 0);
        doc.text(`✗ Audit chain BROKEN at seq ${verification.brokenEntry?.seq}`, 14, 53);
      }
      doc.setTextColor(0, 0, 0);
    }

    // Table data
    const tableData = events.map((event, index) => [
      index + 1,
      new Date(event.time).toLocaleString(),
      event.actor.name,
      event.actor.role,
      event.type,
      JSON.stringify(event.payload).substring(0, 100),
      event.hash.substring(0, 16) + '...',
    ]);

    autoTable(doc, {
      startY: verification ? 58 : 52,
      head: [['#', 'Time', 'Actor', 'Role', 'Event Type', 'Payload (truncated)', 'Hash (truncated)']],
      body: tableData,
      theme: 'striped',
      headStyles: { fillColor: [37, 99, 235] },
      styles: { fontSize: 7, cellPadding: 2 },
      columnStyles: {
        0: { cellWidth: 10 },
        1: { cellWidth: 30 },
        2: { cellWidth: 25 },
        3: { cellWidth: 25 },
        4: { cellWidth: 30 },
        5: { cellWidth: 60 },
        6: { cellWidth: 25 },
      },
      margin: { left: 10, right: 10 },
    });

    doc.save(`timeline-${patient.name}-${patient.bed}-${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const formatEventType = (type: string) => {
    return type
      .replace(/_/g, ' ')
      .toLowerCase()
      .replace(/\b\w/g, l => l.toUpperCase());
  };

  const getEventColor = (type: string) => {
    if (type.includes('ALERT')) return 'bg-red-50 border-red-200 text-red-800';
    if (type.includes('ESCALAT')) return 'bg-amber-50 border-amber-200 text-amber-800';
    if (type.includes('OWNERSHIP') || type.includes('HANDOVER')) return 'bg-blue-50 border-blue-200 text-blue-800';
    if (type.includes('SBAR')) return 'bg-purple-50 border-purple-200 text-purple-800';
    if (type.includes('TASK')) return 'bg-green-50 border-green-200 text-green-800';
    return 'bg-gray-50 border-gray-200 text-gray-800';
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-8">
      <div className="max-w-4xl mx-auto px-4 py-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Incident Timeline</h1>
            {patient && (
              <p className="text-gray-500 mt-1">
                {patient.name} · Bed {patient.bed} · Age {patient.age} · {patient.diagnosis}
              </p>
            )}
          </div>
          <div className="flex gap-2">
            <button
              onClick={exportPDF}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              Export PDF
            </button>
            <button
              onClick={verifyChain}
              className="px-4 py-2 border border-gray-300 rounded-lg font-medium hover:bg-gray-50 flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              Verify Log
            </button>
            {process.env.NODE_ENV !== 'production' && (
              <button
                onClick={tamperLog}
                className="px-4 py-2 border border-red-300 text-red-700 rounded-lg font-medium hover:bg-red-50 flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                Tamper (Dev)
              </button>
            )}
          </div>
        </div>

        {/* Verification status */}
        {verification && (
          <div className={`mb-6 p-4 rounded-lg border flex items-center gap-3 ${
            verification.valid
              ? 'bg-green-50 border-green-200 text-green-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}>
            <svg className="w-6 h-6 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {verification.valid ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              )}
            </svg>
            <div>
              <div className="font-medium">
                {verification.valid ? 'Audit chain verified' : 'Audit chain BROKEN'}
              </div>
              {!verification.valid && verification.brokenEntry && (
                <div className="text-sm mt-1 font-mono">
                  First broken entry: Seq {verification.brokenEntry.seq} · Expected: {verification.brokenEntry.expectedHash.substring(0, 16)}... · Actual: {verification.brokenEntry.actualHash.substring(0, 16)}...
                </div>
              )}
            </div>
          </div>
        )}

        {/* Timeline */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          {events.length === 0 ? (
            <div className="p-12 text-center text-gray-500">
              <svg className="w-12 h-12 mx-auto text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
              <p>No audit events for this patient yet</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {events.map((event, index) => (
                <div
                  key={event.seq}
                  className="p-4 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-2">
                    <div className="flex items-center gap-3">
                      <span className="px-2 py-1 text-xs font-mono font-bold text-gray-500 bg-gray-100 rounded">
                        #{event.seq}
                      </span>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getEventColor(event.type)}`}>
                        {formatEventType(event.type)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-500">
                      <span className="font-mono">{new Date(event.time).toLocaleString()}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 text-sm text-gray-600 mb-2">
                    <span className="font-medium text-gray-900">{event.actor.name}</span>
                    <span className="px-2 py-0.5 rounded-full text-xs bg-gray-100 text-gray-600">
                      {event.actor.role}
                    </span>
                  </div>

                  {/* Payload details */}
                  <details className="group">
                    <summary className="cursor-pointer text-sm text-gray-500 hover:text-gray-700 flex items-center gap-1">
                      <svg className="w-4 h-4 transition-transform group-open:rotate-90" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                      Show details
                    </summary>
                    <div className="mt-2 p-3 bg-gray-50 rounded-lg text-xs font-mono overflow-x-auto">
                      <pre>{JSON.stringify(event.payload, null, 2)}</pre>
                    </div>
                  </details>

                  {/* Hash chain info */}
                  <div className="mt-2 flex items-center gap-2 text-[10px] text-gray-400 font-mono">
                    <span>Prev: {event.prevHash.substring(0, 12)}...</span>
                    <span>Hash: {event.hash.substring(0, 12)}...</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Legend */}
        <div className="mt-6 p-4 bg-gray-50 rounded-lg">
          <h3 className="text-sm font-medium text-gray-700 mb-3">Event Type Legend</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
            <span className="px-2 py-1 rounded bg-red-50 text-red-800">Alert Events</span>
            <span className="px-2 py-1 rounded bg-amber-50 text-amber-800">Escalations</span>
            <span className="px-2 py-1 rounded bg-blue-50 text-blue-800">Handovers</span>
            <span className="px-2 py-1 rounded bg-purple-50 text-purple-800">SBAR</span>
            <span className="px-2 py-1 rounded bg-green-50 text-green-800">Tasks</span>
            <span className="px-2 py-1 rounded bg-gray-50 text-gray-800">Other</span>
          </div>
        </div>
      </div>
    </div>
  );
}