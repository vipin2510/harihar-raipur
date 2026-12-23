import React from 'react';
import { GRIDS, PX, LOCS, BLOCKS, Area } from '../reference';
import type { Cell } from '../domain';

export interface MapPoint { lat: number; lng: number; cls: string; title?: string; r?: number; id?: string; clickable?: boolean; }

// A geo-referenced raster laid under the grid (e.g. the DP-2031 zoning sheet).
export interface MapOverlay { href: string; south: number; west: number; north: number; east: number; opacity?: number; }

interface Props {
  area?: Area;
  overlay?: MapOverlay | null;
  cells?: Cell[];
  minTrees?: number | null;
  sel?: string | null;
  cellAct?: boolean;
  points?: MapPoint[];
  pin?: { lat: number; lng: number } | null;
  hi?: boolean;
  label?: string;
  pinMode?: boolean;
  onCell?: (k: string) => void;
  onPoint?: (id: string) => void;
  onPin?: (lat: number, lng: number) => void;
}

export function MapSVG(props: Props) {
  const { overlay, cells = [], minTrees, sel, cellAct, points = [], pin, hi, label, pinMode } = props;
  const area = props.area || 'city';
  const { lat0: LAT0, lng0: LNG0, cell: CELL, cols: COLS, rows: ROWS } = GRIDS[area];
  const MW = COLS * PX, MH = ROWS * PX;
  const places = area === 'city' ? LOCS
    : [...BLOCKS, { id: 'city', en: 'Raipur city', hi: 'रायपुर शहर', lat: 21.25, lng: 81.63, w: 0 }];
  const max = Math.max(1, ...cells.map((c) => c.trees));
  const gridPaths: string[] = [];
  for (let c = 0; c <= COLS; c++) gridPaths.push(`M${c * PX} 0V${MH}`);
  for (let r = 0; r <= ROWS; r++) gridPaths.push(`M0 ${r * PX}H${MW}`);

  function handlePin(e: React.MouseEvent<SVGSVGElement>) {
    if (!pinMode || !props.onPin) return;
    const rect = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width * MW;
    const y = (e.clientY - rect.top) / rect.height * MH;
    props.onPin(LAT0 + (MH - y) / PX * CELL, LNG0 + x / PX * CELL);
  }

  return (
    <svg
      className="map"
      viewBox={`0 0 ${MW} ${MH}`}
      role="img"
      aria-label={label || 'Raipur map'}
      style={pinMode ? { cursor: 'crosshair' } : undefined}
      onClick={handlePin}
    >
      {overlay && (() => {
        const x = (overlay.west - LNG0) / CELL * PX;
        const y = MH - (overlay.north - LAT0) / CELL * PX;
        const w = (overlay.east - overlay.west) / CELL * PX;
        const h = (overlay.north - overlay.south) / CELL * PX;
        return (
          <image
            href={overlay.href} x={x.toFixed(1)} y={y.toFixed(1)}
            width={w.toFixed(1)} height={h.toFixed(1)}
            preserveAspectRatio="none" opacity={overlay.opacity ?? 0.6} pointerEvents="none"
          />
        );
      })()}
      <path className="mgrid" d={gridPaths.join('')} />
      {cells.map((cl) => {
        const x = cl.c * PX, y = MH - (cl.r + 1) * PX;
        const hot = minTrees != null && cl.trees >= minTrees;
        return (
          <g key={cl.k}>
            <rect
              className="mheat" x={x} y={y} width={PX} height={PX}
              opacity={(0.16 + 0.66 * cl.trees / max).toFixed(2)}
              data-act={cellAct ? 'cell' : undefined}
              style={cellAct ? { cursor: 'pointer' } : undefined}
              onClick={cellAct && props.onCell ? (e) => { e.stopPropagation(); props.onCell!(cl.k); } : undefined}
            >
              <title>{cl.trees} trees, {cl.n} requests</title>
            </rect>
            {hot && <rect className="mhot" x={x + 1} y={y + 1} width={PX - 2} height={PX - 2} pointerEvents="none" />}
            {(hot || cl.k === sel) && <text className="mnum" x={x + PX / 2} y={y + PX / 2 + 4}>{cl.trees}</text>}
          </g>
        );
      })}
      {sel && (() => {
        const [sr, sc] = sel.split('-').map(Number);
        return <rect className="msel" x={sc * PX + 1.5} y={MH - (sr + 1) * PX + 1.5} width={PX - 3} height={PX - 3} pointerEvents="none" />;
      })()}
      {places.map((l) => {
        const x = (l.lng - LNG0) / CELL * PX, y = MH - (l.lat - LAT0) / CELL * PX;
        return (
          <g key={l.id}>
            <circle className="mloc" cx={x.toFixed(1)} cy={y.toFixed(1)} r={2.4} />
            <text className="mlabel" x={(x + 6).toFixed(1)} y={(y + 3.5).toFixed(1)}>{hi ? l.hi : l.en}</text>
          </g>
        );
      })}
      {points.map((p, i) => {
        const x = (p.lng - LNG0) / CELL * PX, y = MH - (p.lat - LAT0) / CELL * PX;
        return (
          <circle
            key={p.id || i}
            className={'pt pt-' + p.cls}
            cx={x.toFixed(1)} cy={y.toFixed(1)} r={p.r || 3.6}
            style={p.clickable ? { cursor: 'pointer' } : undefined}
            onClick={p.clickable && p.id && props.onPoint ? (e) => { e.stopPropagation(); props.onPoint!(p.id!); } : undefined}
          >
            <title>{p.title || ''}</title>
          </circle>
        );
      })}
      {pin && (
        <>
          <circle className="mpin" cx={((pin.lng - LNG0) / CELL * PX).toFixed(1)} cy={(MH - (pin.lat - LAT0) / CELL * PX).toFixed(1)} r={11} pointerEvents="none" />
          <circle className="mpd" cx={((pin.lng - LNG0) / CELL * PX).toFixed(1)} cy={(MH - (pin.lat - LAT0) / CELL * PX).toFixed(1)} r={3.5} pointerEvents="none" />
        </>
      )}
    </svg>
  );
}
