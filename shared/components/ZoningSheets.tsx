import React, { useEffect, useState } from 'react';
import { DP2031 } from '../reference';

// Full-screen viewer for the 7 Raipur DP-2031 zoning sheets (panels A–G).
// Thumbnails open a single sheet that can be zoomed (fit ⇄ 100%) and panned.
export function ZoningSheets({ hi, onClose }: { hi?: boolean; onClose: () => void }) {
  const [open, setOpen] = useState<number | null>(null);
  const [zoom, setZoom] = useState(false);
  const sheet = open != null ? DP2031.sheets[open] : null;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  const name = (s: { en: string; hi: string }) => (hi ? s.hi : s.en);

  return (
    <div className="zsheets" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="zbar" onClick={(e) => e.stopPropagation()}>
        <strong>{hi ? 'विकास योजना 2031 · भू-उपयोग' : 'Development Plan 2031 · Land use'}</strong>
        <span className="zspace" />
        {sheet && (
          <>
            <button className="btn sm ghost" onClick={() => setZoom((z) => !z)}>
              {zoom ? (hi ? 'पूरा दिखाएँ' : 'Fit') : (hi ? 'बड़ा करें' : 'Zoom')}
            </button>
            <a className="btn sm ghost" href={sheet.href} target="_blank" rel="noreferrer">
              {hi ? 'नई विंडो' : 'Open original'}
            </a>
            <button className="btn sm" onClick={() => { setOpen(null); setZoom(false); }}>
              {hi ? '‹ सभी पैनल' : '‹ All panels'}
            </button>
          </>
        )}
        <button className="btn sm" onClick={onClose} aria-label="Close" autoFocus>✕</button>
      </div>

      {sheet ? (
        <div className={'zview' + (zoom ? ' zoom' : '')} onClick={(e) => e.stopPropagation()}>
          <img src={sheet.href} alt={name(sheet)} />
        </div>
      ) : (
        <div className="zgrid" onClick={(e) => e.stopPropagation()}>
          {DP2031.sheets.map((s, i) => (
            <button key={s.id} className="zcard" onClick={() => setOpen(i)}>
              <img src={s.href} alt={name(s)} loading="lazy" />
              <span>{name(s)}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
