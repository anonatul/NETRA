'use client';

import React from 'react';
import { Activity, Flame, Droplets, HeartPulse, Construction, HelpCircle } from 'lucide-react';

interface Report {
  id: string;
  category: string;
  priority: string;
  urgency_score: number;
}

interface StatsOverlayProps {
  reports: Report[];
}

const CATEGORY_CONFIG: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  RESCUE: { label: 'Rescue', color: '#ef4444', icon: <Flame className="w-3 h-3" /> },
  HEALTH: { label: 'Health', color: '#f59e0b', icon: <HeartPulse className="w-3 h-3" /> },
  FOOD_WATER: { label: 'Food & Water', color: '#3b82f6', icon: <Droplets className="w-3 h-3" /> },
  BLOCKAGE: { label: 'Blockage', color: '#8b5cf6', icon: <Construction className="w-3 h-3" /> },
  OTHER: { label: 'Other', color: '#64748b', icon: <HelpCircle className="w-3 h-3" /> },
};

export default function StatsOverlay({ reports }: StatsOverlayProps) {
  if (reports.length === 0) return null;

  // Category breakdown
  const categoryCounts: Record<string, number> = {};
  reports.forEach((r) => {
    categoryCounts[r.category] = (categoryCounts[r.category] || 0) + 1;
  });

  const total = reports.length;
  const sortedCategories = Object.entries(categoryCounts).sort(
    ([, a], [, b]) => b - a
  );

  // Highest urgency
  const highestUrgency = reports.reduce(
    (max, r) => (r.urgency_score > max.urgency_score ? r : max),
    reports[0]
  );

  return (
    <div
      className="flex flex-col gap-2.5 w-[200px] animate-slide-up pointer-events-auto ml-auto mb-5 mr-5"
    >
      {/* Active Incidents Card */}
      <div className="glass-panel-elevated rounded-xl p-3">
        <div className="flex items-center gap-2 mb-2.5">
          <Activity className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
          <span className="text-[10px] font-semibold text-[var(--text-tertiary)] uppercase tracking-wider">
            Active Incidents
          </span>
        </div>
        <div className="flex items-baseline gap-1.5">
          <span className="text-2xl font-bold text-[var(--text-primary)] font-[family-name:var(--font-mono)] tabular-nums">
            {total}
          </span>
          <span className="text-[10px] text-[var(--text-tertiary)]">total</span>
        </div>
      </div>

      {/* Category Breakdown */}
      <div className="glass-panel-elevated rounded-xl p-3">
        <span className="text-[10px] font-semibold text-[var(--text-tertiary)] uppercase tracking-wider">
          By Category
        </span>

        {/* Mini bar chart */}
        <div className="mt-2.5 space-y-2">
          {sortedCategories.map(([category, count]) => {
            const cfg = CATEGORY_CONFIG[category] || CATEGORY_CONFIG.OTHER;
            const pct = Math.round((count / total) * 100);
            return (
              <div key={category}>
                <div className="flex items-center justify-between mb-0.5">
                  <div className="flex items-center gap-1.5">
                    <span style={{ color: cfg.color }}>{cfg.icon}</span>
                    <span className="text-[10px] text-[var(--text-secondary)]">
                      {cfg.label}
                    </span>
                  </div>
                  <span className="text-[10px] font-bold font-[family-name:var(--font-mono)] tabular-nums text-[var(--text-secondary)]">
                    {count}
                  </span>
                </div>
                <div className="h-1 rounded-full bg-[var(--surface-3)] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700 ease-out"
                    style={{
                      width: `${pct}%`,
                      background: cfg.color,
                      opacity: 0.8,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Highest Urgency Highlight */}
      <div
        className="glass-panel-elevated rounded-xl p-3 border-l-[3px]"
        style={{ borderLeftColor: 'var(--priority-critical)' }}
      >
        <span className="text-[10px] font-semibold text-[var(--text-tertiary)] uppercase tracking-wider">
          Highest Urgency
        </span>
        <div className="mt-1.5 flex items-baseline gap-1.5">
          <span
            className="text-lg font-bold font-[family-name:var(--font-mono)] tabular-nums"
            style={{ color: 'var(--priority-critical)' }}
          >
            {highestUrgency.urgency_score}/10
          </span>
          <span className="text-[10px] text-[var(--text-tertiary)] truncate">
            {highestUrgency.category.replace('_', '/')}
          </span>
        </div>
      </div>
    </div>
  );
}
