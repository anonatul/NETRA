'use client';

import React, { useState, useEffect } from 'react';
import { ShieldAlert, Clock } from 'lucide-react';

export default function TopBar({
  connectionStatus,
}: {
  connectionStatus: string;
}) {
  const [time, setTime] = React.useState('');
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
    const updateTime = () => {
      setTime(
        new Date().toLocaleTimeString('en-US', {
          hour12: false,
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const statusDotClass =
    connectionStatus === 'live'
      ? 'status-dot-live'
      : connectionStatus === 'synced'
      ? 'status-dot-synced'
      : connectionStatus === 'offline'
      ? 'status-dot-offline'
      : 'status-dot-reconnecting';

  const statusLabel =
    connectionStatus.charAt(0).toUpperCase() + connectionStatus.slice(1);

  return (
    <header className="relative w-full h-16 shrink-0 flex items-center justify-between px-6" style={{ zIndex: 100, background: 'var(--surface-0)', borderBottom: '1px solid var(--border-subtle)' }}>
      {/* Left — Brand */}
      <div className="flex items-center gap-3">
        <ShieldAlert className="w-7 h-7 text-[var(--accent-primary)]" />
        <span className="text-xl font-black tracking-widest text-[var(--text-primary)]">
          NETRA
        </span>
      </div>

      {/* Right — Status + Clock */}
      <div className="flex items-center gap-6">
        <div className="flex items-center gap-2 px-2.5 py-1 rounded-full border border-[var(--border-subtle)]" style={{ background: 'var(--surface-2)' }}>
          <div className={`status-dot ${statusDotClass}`} />
          <span className="text-[10px] font-medium text-[var(--text-secondary)] font-[family-name:var(--font-mono)]">
            {statusLabel}
          </span>
        </div>

        <div className="flex items-center gap-1.5 text-[var(--text-secondary)]">
          <Clock className="w-3.5 h-3.5" />
          <span
            className="text-[11px] font-[family-name:var(--font-mono)] font-medium tabular-nums min-w-[55px]"
            suppressHydrationWarning
          >
            {mounted ? time : '\u00A0\u00A0:\u00A0\u00A0:\u00A0\u00A0'}
          </span>
        </div>
      </div>
    </header>
  );
}
