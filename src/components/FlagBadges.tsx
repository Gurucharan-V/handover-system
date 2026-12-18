'use client';

interface FlagBadgesProps {
  criticalLabs: number;
  urgentOrders: number;
  overdueMeds: number;
  openTasks: number;
  unackedAlerts: number;
}

export function FlagBadges({ criticalLabs, urgentOrders, overdueMeds, openTasks, unackedAlerts }: FlagBadgesProps) {
  const flags = [
    { count: criticalLabs, label: 'Critical Labs', color: 'bg-red-100 text-red-800 border-red-300', icon: '🔬' },
    { count: urgentOrders, label: 'Urgent Orders', color: 'bg-amber-100 text-amber-800 border-amber-300', icon: '📋' },
    { count: overdueMeds, label: 'Overdue Meds', color: 'bg-orange-100 text-orange-800 border-orange-300', icon: '💊' },
    { count: openTasks, label: 'Open Tasks', color: 'bg-blue-100 text-blue-800 border-blue-300', icon: '✅' },
    { count: unackedAlerts, label: 'Unacked Alerts', color: 'bg-purple-100 text-purple-800 border-purple-300', icon: '🔔' },
  ].filter(f => f.count > 0);

  if (flags.length === 0) {
    return (
      <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800 border border-green-300">
        No flags
      </span>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      {flags.map((flag, i) => (
        <span
          key={i}
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border ${flag.color}`}
        >
          <span>{flag.icon}</span>
          <span>{flag.label}</span>
          <span className="ml-1 px-1.5 py-0.5 rounded-full bg-white/50 text-[10px] font-bold">
            {flag.count}
          </span>
        </span>
      ))}
    </div>
  );
}