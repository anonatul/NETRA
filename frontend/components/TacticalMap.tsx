'use client';

import React, { useState, useEffect } from 'react';
import DeckGL from '@deck.gl/react';
import { ColumnLayer, ScatterplotLayer } from '@deck.gl/layers';
import { Map } from 'react-map-gl/maplibre';
import 'maplibre-gl/dist/maplibre-gl.css';

// Direct MapLibre Raster Style for CartoDB Dark Matter (Bulletproof & Fast)
const MAP_STYLE = {
  version: 8 as const,
  sources: {
    'carto-dark': {
      type: 'raster' as const,
      tiles: [
        'https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png',
        'https://b.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png',
        'https://c.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png',
        'https://d.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png',
      ],
      tileSize: 256,
    },
  },
  layers: [
    {
      id: 'carto-dark-layer',
      type: 'raster' as const,
      source: 'carto-dark',
      minzoom: 0,
      maxzoom: 22,
    },
  ],
};

const INITIAL_VIEW_STATE = {
  latitude: 20.5937,
  longitude: 78.9629,
  zoom: 5,
  pitch: 48,
  bearing: -12,
};

// Updated professional color palette
const COLOR_MAP: Record<string, [number, number, number, number]> = {
  CRITICAL: [239, 68, 68, 230],   // Red
  HIGH: [249, 115, 22, 220],      // Orange
  MEDIUM: [59, 130, 246, 210],    // Blue
  LOW: [100, 116, 139, 180],      // Slate
};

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

interface TacticalMapProps {
  reports: Report[];
  onSelectReport: (report: Report | null) => void;
}

export default function TacticalMap({ reports, onSelectReport }: TacticalMapProps) {
  const [viewState, setViewState] = useState(INITIAL_VIEW_STATE);

  useEffect(() => {
    if (reports.length > 0) {
      setViewState((prev) => ({
        ...prev,
        latitude: 19.076,
        longitude: 72.8777,
        zoom: 11,
        transitionDuration: 2000,
      }));
    }
  }, [reports.length]);

  const columnLayer = new ColumnLayer({
    id: '3d-incident-columns',
    data: reports,
    diskResolution: 12,
    radius: 120,
    extruded: true,
    pickable: true,
    elevationScale: 150,
    getPosition: (d: Report) => [d.longitude, d.latitude],
    getElevation: (d: Report) => d.urgency_score * 10,
    getFillColor: (d: Report) => COLOR_MAP[d.priority] || [59, 130, 246, 200],
    getLineColor: [255, 255, 255, 40],
    lineWidthMinPixels: 1,
    onClick: (info) => {
      if (info.object) {
        onSelectReport(info.object as Report);
      }
    },
  });

  const scatterLayer = new ScatterplotLayer({
    id: 'base-radar-rings',
    data: reports,
    getPosition: (d: Report) => [d.longitude, d.latitude],
    getRadius: (d: Report) => d.urgency_score * 80,
    getFillColor: (d: Report) => {
      const color = COLOR_MAP[d.priority] || [59, 130, 246, 200];
      return [color[0], color[1], color[2], 40];
    },
    stroked: true,
    getLineColor: (d: Report) => COLOR_MAP[d.priority] || [59, 130, 246, 250],
    getLineWidth: 2,
    lineWidthMinPixels: 1,
  });

  return (
    <div className="relative w-full h-full">
      <DeckGL
        viewState={viewState}
        onViewStateChange={(e: any) => setViewState(e.viewState)}
        controller={true}
        layers={[scatterLayer, columnLayer]}
        getTooltip={({ object }: any) =>
          object && {
            html: `
              <div style="
                font-family: var(--font-sans, 'Inter', sans-serif);
                background: rgba(19, 25, 40, 0.95);
                backdrop-filter: blur(16px);
                border: 1px solid rgba(148, 163, 184, 0.12);
                color: #f1f5f9;
                padding: 12px 16px;
                border-radius: 10px;
                min-width: 200px;
                box-shadow: 0 8px 32px rgba(0,0,0,0.35);
              ">
                <div style="
                  display: flex;
                  align-items: center;
                  gap: 8px;
                  margin-bottom: 8px;
                ">
                  <span style="
                    display: inline-block;
                    padding: 2px 8px;
                    border-radius: 99px;
                    font-size: 10px;
                    font-weight: 700;
                    letter-spacing: 0.05em;
                    color: ${getPriorityHex(object.priority)};
                    background: ${getPriorityHex(object.priority)}18;
                    border: 1px solid ${getPriorityHex(object.priority)}40;
                  ">${object.priority}</span>
                  <span style="
                    font-size: 10px;
                    color: #94a3b8;
                    text-transform: uppercase;
                    letter-spacing: 0.06em;
                  ">${object.category.replace('_', ' / ')}</span>
                </div>
                <div style="
                  font-size: 12px;
                  line-height: 1.5;
                  color: #cbd5e1;
                  margin-bottom: 8px;
                ">${object.summary || object.raw_content}</div>
                <div style="
                  display: flex;
                  align-items: center;
                  justify-content: space-between;
                  padding-top: 8px;
                  border-top: 1px solid rgba(148,163,184,0.08);
                ">
                  <span style="
                    font-size: 11px;
                    font-weight: 600;
                    color: ${getPriorityHex(object.priority)};
                    font-family: 'JetBrains Mono', monospace;
                  ">Urgency: ${object.urgency_score}/10</span>
                  <span style="
                    font-size: 10px;
                    color: #64748b;
                    font-family: 'JetBrains Mono', monospace;
                  ">${object.latitude.toFixed(3)}, ${object.longitude.toFixed(3)}</span>
                </div>
              </div>
            `,
            style: {
              background: 'transparent',
              border: 'none',
              padding: '0',
              boxShadow: 'none',
            },
          }
        }
      >
        <Map mapStyle={MAP_STYLE as any} />
      </DeckGL>
    </div>
  );
}

function getPriorityHex(priority: string): string {
  switch (priority) {
    case 'CRITICAL': return '#ef4444';
    case 'HIGH': return '#f97316';
    case 'MEDIUM': return '#3b82f6';
    case 'LOW': return '#64748b';
    default: return '#6366f1';
  }
}