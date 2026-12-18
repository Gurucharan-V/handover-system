'use client';

interface News2BadgeProps {
  score: number;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  trend: 'improving' | 'stable' | 'deteriorating';
  showTrend?: boolean;
  compact?: boolean;
}

export function News2Badge({ score, riskLevel, trend, showTrend = true, compact = false }: News2BadgeProps) {
  const riskColors = {
    LOW: 'news2-low',
    MEDIUM: 'news2-medium',
    HIGH: 'news2-high',
  };

  const trendIcons = {
    improving: (
      <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
      </svg>
    ),
    stable: (
      <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14" />
      </svg>
    ),
    deteriorating: (
      <svg className="w-4 h-4 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
      </svg>
    ),
  };

  const trendLabels = {
    improving: 'Improving',
    stable: 'Stable',
    deteriorating: 'Deteriorating',
  };

  return (
    <div className={`inline-flex flex-wrap items-center max-w-full rounded-lg border ${riskColors[riskLevel]} ${compact ? 'gap-1 px-2.5 py-1 text-xs' : 'gap-1.5 px-3 py-1.5 text-base'}`}>
      <span className={`font-bold ${compact ? 'text-base' : 'text-xl'}`}>{score}</span>
      <span className="font-medium capitalize">{riskLevel.toLowerCase()}</span>
      {showTrend && (
        <span className="inline-flex items-center gap-1">
          <span className="text-[10px] text-gray-500 uppercase">trend</span>
          <span className="flex items-center">{trendIcons[trend]}</span>
          <span className="text-xs capitalize">{trendLabels[trend]}</span>
        </span>
      )}
    </div>
  );
}