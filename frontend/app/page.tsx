'use client';

import React, { useState, useEffect } from 'react';
import TopBar from '@/components/TopBar';
import TacticalMap from '@/components/TacticalMap';
import PrioritySidebar from '@/components/PrioritySidebar';
import IncidentDetailPanel from '@/components/IncidentDetailPanel';
import StatsOverlay from '@/components/StatsOverlay';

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
  status?: string;
}

export default function Dashboard() {
  const [reports, setReports] = useState<Report[]>([]);
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<string>('CONNECTING');

  // 1. Initial Data Fetch
  useEffect(() => {
    fetch('http://localhost:8000/api/v1/reports')
      .then((res) => res.json())
      .then((data) => {
        setReports(data);
        setConnectionStatus('SYNCED');
      })
      .catch((err) => {
        console.error('Failed to fetch initial reports:', err);
        setConnectionStatus('OFFLINE');
      });
  }, []);

  // 2. SSE Listener for Real-Time Incoming Incident Drops
  useEffect(() => {
    const eventSource = new EventSource('http://localhost:8000/api/v1/reports/stream');

    eventSource.onopen = () => setConnectionStatus('LIVE');

    eventSource.onmessage = (event) => {
      try {
        const newReport: Report = JSON.parse(event.data);
        // Handle resolution events — remove resolved reports
        if (newReport.status === 'RESOLVED') {
          setReports((prev) => prev.filter((r) => r.id !== newReport.id));
          setSelectedReport((prev) => (prev?.id === newReport.id ? null : prev));
          return;
        }
        setReports((prev) => {
          // Prevent duplicates
          if (prev.some((r) => r.id === newReport.id)) return prev;
          return [newReport, ...prev];
        });
      } catch (err) {
        console.error('SSE JSON parse error:', err);
      }
    };

    eventSource.onerror = () => {
      setConnectionStatus('RECONNECTING');
    };

    return () => {
      eventSource.close();
    };
  }, []);

  // Resolve an incident
  async function handleResolve(reportId: string) {
    try {
      const res = await fetch(`http://localhost:8000/api/v1/reports/${reportId}/resolve`, {
        method: 'PATCH',
      });
      if (!res.ok) throw new Error('Failed to resolve');
      // Optimistically remove from local state
      setReports((prev) => prev.filter((r) => r.id !== reportId));
      setSelectedReport(null);
    } catch (err) {
      console.error('Failed to resolve incident:', err);
    }
  }

  // Filter out resolved reports for display
  const activeReports = reports.filter((r) => r.status !== 'RESOLVED');

  return (
    <main className="relative w-screen h-screen overflow-hidden flex flex-col" style={{ background: 'var(--surface-0)' }}>
      {/* Top Bar */}
      <TopBar connectionStatus={connectionStatus} />

      {/* Main Content Area */}
      <div className="flex flex-1 min-h-0 relative">
        {/* Left Sidebar — Incident Feed */}
        <PrioritySidebar
          reports={activeReports}
          selectedReport={selectedReport}
          onSelectReport={setSelectedReport}
          connectionStatus={connectionStatus}
        />

        {/* Map Area */}
        <div className="flex-1 h-full relative">
          <TacticalMap reports={activeReports} onSelectReport={setSelectedReport} />
        </div>
      </div>

      {/* 
        Overlays rendered OUTSIDE the map container, as direct children of <main>.
        This ensures they sit above the DeckGL canvas stacking context.
      */}

      {/* Stats Overlay — anchored to bottom-right */}
      <div
        style={{
          position: 'fixed',
          bottom: 20,
          right: 20,
          zIndex: 50,
          pointerEvents: 'none',
        }}
      >
        <StatsOverlay reports={activeReports} />
      </div>

      {/* Incident Detail Panel — slides in from right */}
      {selectedReport && (
        <div
          style={{
            position: 'fixed',
            top: 80,
            right: 0,
            width: 380,
            maxHeight: 'calc(100vh - 100px)',
            zIndex: 45,
          }}
        >
          <IncidentDetailPanel
            report={selectedReport}
            onClose={() => setSelectedReport(null)}
            onResolve={handleResolve}
          />
        </div>
      )}
    </main>
  );
}