'use client';

import React from 'react';
import { PhoneCall, Radio, Layers, Search } from 'lucide-react';

interface Report {
  id: string;
  source_type: string;
  caller_phone?: string;
  latitude: number;
  longitude: number;
  category: string;
  priority: string;
  urgency_score: number;
  summary?: string;
  raw_content: string;
  created_at: string;
}

interface SidebarProps {
  reports: Report[];
  selectedReport: Report | null;
  onSelectReport: (report: Report | null) => void;
  connectionStatus: string;
}

const PRIORITY_BAR: Record<string, string> = {
  CRITICAL: 'priority-bar-critical',
  HIGH: 'priority-bar-high',
  MEDIUM: 'priority-bar-medium',
  LOW: 'priority-bar-low',
};

const PRIORITY_BADGE: Record<string, { color: string; bg: string; border: string }> = {
  CRITICAL: {
    color: 'var(--priority-critical)',
    bg: 'var(--priority-critical-soft)',
    border: 'rgba(239, 68, 68, 0.25)',
  },
  HIGH: {
    color: 'var(--priority-high)',
    bg: 'var(--priority-high-soft)',
    border: 'rgba(249, 115, 22, 0.25)',
  },
  MEDIUM: {
    color: 'var(--priority-medium)',
    bg: 'var(--priority-medium-soft)',
    border: 'rgba(59, 130, 246, 0.25)',
  },
  LOW: {
    color: 'var(--priority-low)',
    bg: 'var(--priority-low-soft)',
    border: 'rgba(100, 116, 139, 0.25)',
  },
};

export default function PrioritySidebar({
  reports,
  selectedReport,
  onSelectReport,
  connectionStatus,
}: SidebarProps) {
  // Sort high priority & high urgency score first
  const sortedReports = [...reports].sort(
    (a, b) => b.urgency_score - a.urgency_score
  );

  const criticalCount = reports.filter((r) => r.priority === 'CRITICAL').length;
  const highCount = reports.filter((r) => r.priority === 'HIGH').length;
  const medCount = reports.filter((r) => r.priority === 'MEDIUM').length;
  const lowCount = reports.filter((r) => r.priority === 'LOW').length;
  const scrollContainerRef = React.useRef<HTMLDivElement>(null);
  const itemsRef = React.useRef<Array<HTMLDivElement | null>>([]);


  return (
    <div
      className="relative w-[340px] shrink-0 min-h-0 h-full max-h-full overflow-hidden glass-panel flex flex-col border-r border-[var(--border-subtle)] animate-slide-left"
      style={{ zIndex: 20 }}
    >
      {/* Section Label */}
      <div className="px-4 pt-4 pb-2 shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
            <span className="text-[11px] font-semibold text-[var(--text-secondary)] uppercase tracking-wider">
              Incident Feed
            </span>
          </div>
          <span className="text-[10px] font-[family-name:var(--font-mono)] tabular-nums text-[var(--text-tertiary)]">
            {reports.length} reports
          </span>
        </div>
      </div>

      {/* Priority Summary Strip */}
      <div className="px-4 pb-3 shrink-0">
        <div className="flex gap-1.5">
          <PriorityChip label="Critical" count={criticalCount} color="var(--priority-critical)" />
          <PriorityChip label="High" count={highCount} color="var(--priority-high)" />
          <PriorityChip label="Med" count={medCount} color="var(--priority-medium)" />
          <PriorityChip label="Low" count={lowCount} color="var(--priority-low)" />
        </div>
      </div>

      {/* Divider */}
      <div className="h-px bg-[var(--border-subtle)] mx-4 shrink-0" />

      {/* Incident Cards - Standard Scroll Container */}
      <div 
        ref={scrollContainerRef}
        className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-4 py-4 space-y-3"
        style={{ overscrollBehavior: 'contain' }}
      >
        {sortedReports.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full gap-3 text-center">
            <Search className="w-8 h-8 text-[var(--text-muted)]" />
            <div>
              <p className="text-sm text-[var(--text-secondary)]">No incidents yet</p>
              <p className="text-xs text-[var(--text-tertiary)] mt-1">
                Waiting for incoming reports…
              </p>
            </div>
          </div>
        )}

        {sortedReports.map((report, idx) => {
          const isSelected = selectedReport?.id === report.id;
          const badgeCfg = PRIORITY_BADGE[report.priority] || PRIORITY_BADGE.LOW;
          const barClass = PRIORITY_BAR[report.priority] || 'priority-bar-low';
          const relTime = getRelativeTimeShort(report.created_at);

          return (
            <div
              key={report.id}
              ref={(el) => {
                if (el) itemsRef.current[idx] = el;
              }}
              onClick={() => onSelectReport(report)}
              className={`p-3.5 rounded-xl cursor-pointer transition-colors duration-200 ${barClass}`}
              style={{
                background: isSelected ? 'var(--surface-2)' : 'transparent',
                border: isSelected
                  ? '1px solid rgba(226, 232, 240, 0.5)' // Silver border for selected
                  : '1px solid var(--border-subtle)',
                boxShadow: isSelected
                  ? '0 4px 24px rgba(0, 0, 0, 0.4), 0 1px 3px rgba(255,255,255,0.1)'
                  : undefined,
              }}
              onMouseEnter={(e) => {
                if (!isSelected) {
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.03)';
                  e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.2)';
                }
              }}
              onMouseLeave={(e) => {
                if (!isSelected) {
                  e.currentTarget.style.background = 'transparent';
                  e.currentTarget.style.borderColor = 'var(--border-subtle)';
                }
              }}
            >
              {/* Top row: Category + Urgency */}
              <div className="flex items-center justify-between mb-1.5">
                <span
                  className="px-2 py-0.5 rounded-full text-[9px] font-bold tracking-wider uppercase"
                  style={{
                    color: badgeCfg.color,
                    background: badgeCfg.bg,
                    border: `1px solid ${badgeCfg.border}`,
                  }}
                >
                  {report.category.replace('_', '/')} · {report.priority}
                </span>

                <span
                  className="text-[10px] font-bold font-[family-name:var(--font-mono)] tabular-nums"
                  style={{ color: badgeCfg.color }}
                >
                  {report.urgency_score}/10
                </span>
              </div>

              {/* Summary */}
              <p className="text-[12px] text-[var(--text-primary)] line-clamp-2 leading-relaxed mb-2">
                {report.summary || report.raw_content}
              </p>

              {/* Bottom row: source + time */}
              <div className="flex items-center justify-between text-[10px] text-[var(--text-tertiary)]">
                <span className="flex items-center gap-1.5">
                  {report.source_type === 'BLUETOOTH_MESH' ? (
                    <Radio className="w-3 h-3 text-[var(--accent-primary)]" />
                  ) : (
                    <PhoneCall className="w-3 h-3 text-[var(--accent-primary)]" />
                  )}
                  <span className="font-[family-name:var(--font-mono)]">
                    {report.caller_phone || 'Anonymous'}
                  </span>
                </span>
                <span className="font-[family-name:var(--font-mono)]">{relTime}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function PriorityChip({
  label,
  count,
  color,
}: {
  label: string;
  count: number;
  color: string;
}) {
  return (
    <div
      className="flex items-center gap-1 px-2 py-1 rounded-lg border border-[var(--border-subtle)] flex-1 justify-center"
      style={{ background: 'var(--surface-2)' }}
    >
      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: color }} />
      <span className="text-[9px] text-[var(--text-tertiary)] hidden lg:inline">{label}</span>
      <span
        className="text-[10px] font-bold font-[family-name:var(--font-mono)] tabular-nums"
        style={{ color }}
      >
        {count}
      </span>
    </div>
  );
}

function getRelativeTimeShort(dateStr: string): string {
  try {
    const diff = Math.max(0, Date.now() - new Date(dateStr).getTime());
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'now';
    if (mins < 60) return `${mins}m`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h`;
    return `${Math.floor(hours / 24)}d`;
  } catch {
    return '—';
  }
}