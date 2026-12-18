'use client';

import { useAuth, User } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import { useState, useEffect, FormEvent } from 'react';

type PortalCategory = 'DOCTOR' | 'NURSE' | 'STAFF';

interface PatientPreview {
  id: string;
  name: string;
  bed: string;
  age: number;
  diagnosis: string;
}

const PORTAL_CONFIG: Record<
  PortalCategory,
  {
    label: string;
    subtitle: string;
    idPlaceholder: string;
    namePlaceholder: string;
    accentBg: string;
    accentText: string;
    accentBorder: string;
    buttonBg: string;
    ringFocus: string;
  }
> = {
  DOCTOR: {
    label: 'Doctors',
    subtitle: 'Attending & On-Call Physicians',
    idPlaceholder: 'e.g. DOC-101',
    namePlaceholder: 'e.g. Dr. Sarah Chen',
    accentBg: 'bg-[#FBF0ED]',
    accentText: 'text-[#9A3B2C]',
    accentBorder: 'border-[#B84A39]',
    buttonBg: 'bg-[#B84A39] hover:bg-[#9A3B2C]',
    ringFocus: 'focus:ring-[#B84A39] focus:border-[#B84A39]',
  },
  NURSE: {
    label: 'Nurses',
    subtitle: 'Registered Ward & Telemetry Nurses',
    idPlaceholder: 'e.g. NUR-201',
    namePlaceholder: 'e.g. RN Maria Rodriguez',
    accentBg: 'bg-[#EDF5F1]',
    accentText: 'text-[#23523E]',
    accentBorder: 'border-[#2A6049]',
    buttonBg: 'bg-[#2A6049] hover:bg-[#1F4A37]',
    ringFocus: 'focus:ring-[#2A6049] focus:border-[#2A6049]',
  },
  STAFF: {
    label: 'Department Staff',
    subtitle: 'Charge Nurse, Senior Resident & RRT',
    idPlaceholder: 'e.g. CHG-301',
    namePlaceholder: 'e.g. Charge Nurse Patricia Lee',
    accentBg: 'bg-[#FDF5E6]',
    accentText: 'text-[#8F5208]',
    accentBorder: 'border-[#B4690E]',
    buttonBg: 'bg-[#B4690E] hover:bg-[#8F5208]',
    ringFocus: 'focus:ring-[#B4690E] focus:border-[#B4690E]',
  },
};

export default function LoginPage() {
  const { users, loginWithUser, isLoading } = useAuth();
  const router = useRouter();

  const [activePortal, setActivePortal] = useState<PortalCategory>('DOCTOR');
  const [staffId, setStaffId] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [patients, setPatients] = useState<PatientPreview[]>([]);

  useEffect(() => {
    fetch('/api/patients?preview=true')
      .then(res => (res.ok ? res.json() : { patients: [] }))
      .then(data => setPatients(data.patients || []))
      .catch(() => {});
  }, []);

  const redirectForUser = (u: User) => {
    if (u.role === 'CHARGE_NURSE') {
      router.push('/dashboard');
    } else if (['DOCTOR', 'NURSE'].includes(u.role)) {
      router.push('/my-patients');
    } else if (['SENIOR_RESIDENT', 'RRT'].includes(u.role)) {
      router.push('/alerts');
    } else {
      router.push('/my-patients');
    }
  };

  const handlePortalChange = (cat: PortalCategory) => {
    setActivePortal(cat);
    setStaffId('');
    setFullName('');
    setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          staffId,
          name: fullName,
          category: activePortal,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Invalid credentials');
        setSubmitting(false);
        return;
      }

      loginWithUser(data.user);
      redirectForUser(data.user);
    } catch {
      setError('Unable to sign in. Please try again.');
      setSubmitting(false);
    }
  };

  const handleQuickLogin = (u: User) => {
    loginWithUser(u);
    redirectForUser(u);
  };

  const portalUsers = users.filter(u => {
    if (activePortal === 'DOCTOR') return u.role === 'DOCTOR';
    if (activePortal === 'NURSE') return u.role === 'NURSE';
    return ['CHARGE_NURSE', 'SENIOR_RESIDENT', 'RRT'].includes(u.role);
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#1C1917]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#B84A39]"></div>
      </div>
    );
  }

  const config = PORTAL_CONFIG[activePortal];

  return (
    <div
      className="min-h-screen bg-cover bg-center bg-fixed relative"
      style={{ backgroundImage: "url('/images/hospital-bg.jpg')" }}
    >
      {/* Warm atmospheric hospital overlay */}
      <div className="min-h-screen bg-gradient-to-br from-[#161311]/80 via-[#1F1A17]/70 to-[#2B1C16]/75 py-8 px-4">
        <div className="max-w-6xl mx-auto">
          {/* Top Hospital Header Banner */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6 bg-[#FAF6F0]/95 backdrop-blur-md rounded-xl border border-[#E2D9CB] px-6 py-4 shadow-lg">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-[#B84A39] text-[#FAF6F0] flex items-center justify-center font-bold text-lg shadow-sm">
                H+
              </div>
              <div>
                <h1 className="text-xl font-bold text-[#1C1917]">
                  St. Jude General Hospital — Ward Handover
                </h1>
                <p className="text-sm text-[#5C534A]">
                  Clinical Shift-Handover &amp; Escalation System (Wards 3A–3C)
                </p>
              </div>
            </div>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#FBF0ED] border border-[#E8C5BA] text-[#9A3B2C] text-xs font-medium self-start sm:self-center">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#B84A39] opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#B84A39]"></span>
              </span>
              Prototype — Synthetic Data Only
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column: Separate Login Portals */}
            <div className="lg:col-span-7 bg-[#FAF6F0]/95 backdrop-blur-md rounded-xl border border-[#E2D9CB] shadow-xl overflow-hidden">
              {/* Portal Tabs */}
              <div className="grid grid-cols-3 border-b border-[#E2D9CB] bg-[#EFE9DF]/80">
                {(['DOCTOR', 'NURSE', 'STAFF'] as PortalCategory[]).map(cat => {
                  const isActive = activePortal === cat;
                  const tabCfg = PORTAL_CONFIG[cat];
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => handlePortalChange(cat)}
                      className={`py-3.5 px-3 text-center transition-colors border-b-2 ${
                        isActive
                          ? `bg-[#FAF6F0] ${tabCfg.accentBorder} ${tabCfg.accentText} font-semibold`
                          : 'border-transparent text-[#5C534A] hover:text-[#1C1917] hover:bg-[#FAF6F0]/50 font-medium'
                      }`}
                    >
                      <div className="text-sm">{tabCfg.label}</div>
                      <div className="text-[11px] text-[#7D7267] hidden sm:block mt-0.5">
                        {cat === 'DOCTOR'
                          ? 'MD / Attending'
                          : cat === 'NURSE'
                          ? 'RN / Ward'
                          : 'Charge / SR / RRT'}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="p-6">
                <div className={`rounded-lg px-4 py-3 mb-5 border border-black/5 ${config.accentBg}`}>
                  <div className={`text-sm font-semibold ${config.accentText}`}>
                    {config.label} Login Portal
                  </div>
                  <div className="text-xs text-[#5C534A] mt-0.5">{config.subtitle}</div>
                </div>

                {/* ID + Name Login Form */}
                <form onSubmit={handleSubmit} className="space-y-4 mb-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wide text-[#5C534A] mb-1.5">
                        Staff ID Number
                      </label>
                      <input
                        type="text"
                        value={staffId}
                        onChange={e => setStaffId(e.target.value)}
                        placeholder={config.idPlaceholder}
                        required
                        className={`w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#D8CFC2] text-sm font-mono text-[#1C1917] focus:outline-none focus:ring-2 ${config.ringFocus}`}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wide text-[#5C534A] mb-1.5">
                        Full Name
                      </label>
                      <input
                        type="text"
                        value={fullName}
                        onChange={e => setFullName(e.target.value)}
                        placeholder={config.namePlaceholder}
                        required
                        className={`w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#D8CFC2] text-sm text-[#1C1917] focus:outline-none focus:ring-2 ${config.ringFocus}`}
                      />
                    </div>
                  </div>

                  {error && (
                    <div className="p-3 rounded-lg bg-[#FBF0ED] border border-[#E8C5BA] text-sm text-[#9A3B2C]">
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className={`w-full py-2.5 px-4 rounded-lg text-[#FAF6F0] text-sm font-semibold transition-colors shadow-sm disabled:opacity-50 ${config.buttonBg}`}
                  >
                    {submitting
                      ? 'Signing in...'
                      : `Sign in as ${activePortal === 'STAFF' ? 'Department Staff' : config.label.slice(0, -1)}`}
                  </button>
                </form>

                {/* Quick Select Staff Directory */}
                <div className="border-t border-[#E2D9CB] pt-5">
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-xs font-semibold uppercase tracking-wide text-[#5C534A]">
                      On-Roster {config.label} (Click for 1-Tap Demo Login)
                    </h2>
                    <span className="text-xs text-[#7D7267]">{portalUsers.length} staff</span>
                  </div>

                  <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                    {portalUsers.map(u => (
                      <div
                        key={u.id}
                        className="flex items-center justify-between gap-3 p-3 rounded-lg bg-white/80 border border-[#E2D9CB] hover:border-[#C9BEB0] hover:bg-white transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`px-2.5 py-1 rounded-md text-xs font-mono font-bold flex-shrink-0 ${config.accentBg} ${config.accentText}`}
                          >
                            {u.staffId}
                          </span>
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-[#1C1917] truncate">
                              {u.name}
                            </div>
                            <div className="text-xs text-[#5C534A] flex items-center gap-2 flex-wrap">
                              <span>{u.department || 'General Ward'}</span>
                              <span>·</span>
                              <span>{u.role.replace('_', ' ')}</span>
                              {u.shift && (
                                <span className="px-1.5 py-0.5 rounded bg-[#EFE9DF] text-[#4A423B] font-medium">
                                  {u.shift} SHIFT
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setStaffId(u.staffId);
                              setFullName(u.name);
                              setError(null);
                            }}
                            className="px-2.5 py-1.5 rounded-md text-xs font-medium text-[#5C534A] bg-[#EFE9DF] hover:bg-[#E2D9CB]"
                          >
                            Fill
                          </button>
                          <button
                            type="button"
                            onClick={() => handleQuickLogin(u)}
                            className={`px-3 py-1.5 rounded-md text-xs font-semibold text-[#FAF6F0] ${config.buttonBg}`}
                          >
                            Sign In
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Current Hospital Ward Patients Preview */}
            <div className="lg:col-span-5 bg-[#FAF6F0]/95 backdrop-blur-md rounded-xl border border-[#E2D9CB] shadow-xl p-6 flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-base font-bold text-[#1C1917]">Admitted Ward Patients</h2>
                  <p className="text-xs text-[#5C534A]">Live census across Wards 3A, 3B &amp; 3C</p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#2A6049] text-[#FAF6F0] text-xs font-semibold">
                  {patients.length} Admitted
                </span>
              </div>

              <div className="space-y-2 overflow-y-auto max-h-[470px] pr-1 flex-1">
                {patients.map(p => (
                  <div
                    key={p.id}
                    className="p-3 rounded-lg border border-[#E2D9CB] bg-white/80 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-[#2B2623] text-[#FAF6F0] text-xs font-mono font-semibold">
                          {p.bed}
                        </span>
                        <span className="text-sm font-semibold text-[#1C1917] truncate">
                          {p.name}
                        </span>
                      </div>
                      <div className="text-xs text-[#5C534A] mt-1 truncate">{p.diagnosis}</div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-[#EFE9DF] text-[#4A423B] text-xs flex-shrink-0 font-medium">
                      {p.age}y
                    </span>
                  </div>
                ))}
                {patients.length === 0 && (
                  <div className="text-center py-10 text-sm text-[#7D7267]">
                    Loading ward census...
                  </div>
                )}
              </div>

              <div className="mt-4 pt-4 border-t border-[#E2D9CB] text-xs text-[#5C534A] space-y-1">
                <p>
                  Sign in to view NEWS2 risk scores, accept shift handovers, edit SBAR, and manage
                  alerts.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
