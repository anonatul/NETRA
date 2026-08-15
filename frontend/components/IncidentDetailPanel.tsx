'use client';

import React from 'react';
import {
  X,
  MapPin,
  PhoneCall,
  Radio,
  Clock,
  Copy,
  AlertTriangle,
  Activity,
  CheckCircle,
} from 'lucide-react';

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

interface IncidentDetailPanelProps {
  report: Report;
  onClose: () => void;
  onResolve?: (reportId: string) => void;
}

export default function IncidentDetailPanel({
  report,
  onClose,
  onResolve,
}: IncidentDetailPanelProps) {
  const [confirmResolve, setConfirmResolve] = React.useState(false);
  const [resolving, setResolving] = React.useState(false);
  const priorityConfig: Record<
    string,
    { color: string; bg: string; border: string; label: string }
  > = {
    CRITICAL: {
      color: 'var(--priority-critical)',
      bg: 'var(--priority-critical-soft)',
      border: 'rgba(239, 68, 68, 0.25)',
      label: 'Critical',
    },
    HIGH: {
      color: 'var(--priority-high)',
      bg: 'var(--priority-high-soft)',
      border: 'rgba(249, 115, 22, 0.25)',
      label: 'High',
    },
    MEDIUM: {
      color: 'var(--priority-medium)',
      bg: 'var(--priority-medium-soft)',
      border: 'rgba(59, 130, 246, 0.25)',
      label: 'Medium',
    },
    LOW: {
      color: 'var(--priority-low)',
      bg: 'var(--priority-low-soft)',
      border: 'rgba(100, 116, 139, 0.25)',
      label: 'Low',
    },
  };

  const cfg = priorityConfig[report.priority] || priorityConfig.LOW;

  const relativeTime = getRelativeTime(report.created_at);

  function copyToClipboard(text: string) {
    navigator.clipboard.writeText(text);
  }

  return (
    <div className="w-full h-auto max-h-full animate-slide-right">
      <div className="glass-panel-elevated flex flex-col rounded-2xl overflow-hidden m-2 border border-[var(--border-subtle)] shadow-2xl">
        {/* Header */}
        <div className="p-4 pb-3 flex items-start justify-between border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: cfg.bg, border: `1px solid ${cfg.border}` }}
            >
              <AlertTriangle className="w-4.5 h-4.5" style={{ color: cfg.color }} />
            </div>
            <div>
              <p className="text-xs font-semibold text-[var(--text-primary)]">
                {report.category.replace('_', ' / ')}
              </p>
              <p className="text-[10px] text-[var(--text-tertiary)] font-[family-name:var(--font-mono)]">
                ID: {report.id.slice(0, 8)}…
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/5 transition-colors text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Priority + Urgency */}
          <div className="flex items-center gap-3">
            <span
              className="px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wider uppercase"
              style={{
                color: cfg.color,
                background: cfg.bg,
                border: `1px solid ${cfg.border}`,
              }}
            >
              {cfg.label}
            </span>
            <div className="flex-1">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] text-[var(--text-tertiary)]">Urgency</span>
                <span
                  className="text-xs font-bold font-[family-name:var(--font-mono)]"
                  style={{ color: cfg.color }}
                >
                  {report.urgency_score}/10
                </span>
              </div>
              <div className="urgency-gauge">
                <div
                  className="urgency-gauge-fill"
                  style={{
                    width: `${report.urgency_score * 10}%`,
                    background: `linear-gradient(90deg, ${cfg.color}88, ${cfg.color})`,
                  }}
                />
              </div>
            </div>
          </div>

          {/* Summary */}
          <div>
            <SectionLabel>Summary</SectionLabel>
            <p className="text-[13px] text-[var(--text-primary)] leading-relaxed">
              {report.summary || 'No AI summary available.'}
            </p>
          </div>

          {/* Raw Transcript */}
          <div>
            <SectionLabel>Raw Transcript</SectionLabel>
            <div className="p-3 rounded-lg border border-[var(--border-subtle)]" style={{ background: 'var(--surface-2)' }}>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed font-[family-name:var(--font-mono)]">
                {report.raw_content}
              </p>
            </div>
          </div>

          {/* Details Grid */}
          <div className="grid grid-cols-2 gap-3">
            {/* Source */}
            <DetailCard
              icon={
                report.source_type === 'BLUETOOTH_MESH' ? (
                  <Radio className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                ) : (
                  <PhoneCall className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                )
              }
              label="Source"
              value={report.source_type.replace('_', ' ')}
            />

            {/* Phone */}
            <DetailCard
              icon={<PhoneCall className="w-3.5 h-3.5 text-[var(--accent-primary)]" />}
              label="Caller"
              value={report.caller_phone || 'Anonymous'}
            />

            {/* Time */}
            <DetailCard
              icon={<Clock className="w-3.5 h-3.5 text-[var(--accent-primary)]" />}
              label="Reported"
              value={relativeTime}
            />

            {/* Coordinates */}
            <div
              className="p-2.5 rounded-lg border border-[var(--border-subtle)] cursor-pointer hover:border-[var(--accent-primary)]/30 transition-colors group"
              style={{ background: 'var(--surface-2)' }}
              onClick={() =>
                copyToClipboard(`${report.latitude}, ${report.longitude}`)
              }
            >
              <div className="flex items-center gap-1.5 mb-1">
                <MapPin className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                <span className="text-[9px] text-[var(--text-tertiary)] uppercase tracking-wider font-medium">
                  Coordinates
                </span>
                <Copy className="w-2.5 h-2.5 text-[var(--text-muted)] ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
              <p className="text-[11px] text-[var(--text-secondary)] font-[family-name:var(--font-mono)] tabular-nums">
                {report.latitude.toFixed(4)}, {report.longitude.toFixed(4)}
              </p>
            </div>
          </div>

          {/* Resolve Button */}
          {onResolve && (
            <div className="pt-2 border-t border-[var(--border-subtle)]">
              {!confirmResolve ? (
                <button
                  onClick={() => setConfirmResolve(true)}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all duration-200 border border-[var(--border-subtle)] hover:border-green-500/40 hover:bg-green-500/10 text-[var(--text-secondary)] hover:text-green-400"
                  style={{ background: 'var(--surface-2)' }}
                >
                  <CheckCircle className="w-3.5 h-3.5" />
                  Resolve Incident
                </button>
              ) : (
                <div className="flex gap-2">
                  <button
                    onClick={() => setConfirmResolve(false)}
                    className="flex-1 px-4 py-2.5 rounded-xl text-xs font-semibold border border-[var(--border-subtle)] text-[var(--text-tertiary)] hover:text-[var(--text-secondary)] hover:bg-white/5 transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    disabled={resolving}
                    onClick={async () => {
                      setResolving(true);
                      await onResolve(report.id);
                      setResolving(false);
                    }}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all duration-200 bg-green-500/20 border border-green-500/30 text-green-400 hover:bg-green-500/30"
                  >
                    <CheckCircle className="w-3.5 h-3.5" />
                    {resolving ? 'Resolving…' : 'Confirm'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[10px] text-[var(--text-tertiary)] uppercase tracking-wider font-semibold mb-1.5">
      {children}
    </p>
  );
}

function DetailCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="p-2.5 rounded-lg border border-[var(--border-subtle)]" style={{ background: 'var(--surface-2)' }}>
      <div className="flex items-center gap-1.5 mb-1">
        {icon}
        <span className="text-[9px] text-[var(--text-tertiary)] uppercase tracking-wider font-medium">
          {label}
        </span>
      </div>
      <p className="text-[11px] text-[var(--text-secondary)] font-[family-name:var(--font-mono)] truncate">
        {value}
      </p>
    </div>
  );
}

function getRelativeTime(dateStr: string): string {
  try {
    const now = Date.now();
    const then = new Date(dateStr).getTime();
    const diff = Math.max(0, now - then);
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  } catch {
    return '—';
  }
}
