import React from 'react';
import type { Tree } from '../types';
import { fds, ts } from '../domain';

export function HeightChart({ tree, hi }: { tree: Tree; hi?: boolean }) {
  const ups = tree.updates.filter((u) => u.height_cm != null);
  if (ups.length < 2) return <p className="muted">{hi ? 'ग्राफ के लिए अभी पूरी जानकारी नहीं है।' : 'Not enough updates yet to draw a growth curve.'}</p>;
  const W = 520, H = 190, L = 40, B = 26, Tp = 10, Rr = 14;
  const x0 = ts(tree.planted_on);
  const x1 = Math.max(Date.now(), ts(ups[ups.length - 1].ts));
  const ym = Math.ceil(Math.max(...ups.map((u) => u.height_cm)) / 50) * 50;
  const sx = (t: number) => L + (t - x0) / (x1 - x0 || 1) * (W - L - Rr);
  const sy = (h: number) => H - B - h / ym * (H - B - Tp);
  const marks = [0, ym / 2, ym];
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Height over time">
      {marks.map((v) => (
        <g key={v}>
          <line className="ax" x1={L} x2={W - Rr} y1={sy(v).toFixed(1)} y2={sy(v).toFixed(1)} />
          <text className="tx" x={L - 6} y={(sy(v) + 4).toFixed(1)} textAnchor="end">{v}</text>
        </g>
      ))}
      <text className="tx" x={L} y={H - 6} textAnchor="start">{fds(x0)}</text>
      <text className="tx" x={(L + W - Rr) / 2} y={H - 6} textAnchor="middle">{fds(x0 + (x1 - x0) / 2)}</text>
      <text className="tx" x={W - Rr} y={H - 6} textAnchor="end">{fds(x1)}</text>
      <text className="tx" x={4} y={10}>cm</text>
      <polyline className="ln" points={ups.map((u) => `${sx(ts(u.ts)).toFixed(1)},${sy(u.height_cm).toFixed(1)}`).join(' ')} />
      {ups.map((u, i) => (
        <circle key={u.id || i} className="dt" cx={sx(ts(u.ts)).toFixed(1)} cy={sy(u.height_cm).toFixed(1)} r={i === ups.length - 1 ? 5 : 3.2} />
      ))}
    </svg>
  );
}
