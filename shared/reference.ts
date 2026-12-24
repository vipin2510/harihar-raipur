// Static reference data and domain constants (ported from the original mockup).
// Localities, site types, spaces, geo grid, help taxonomy and planting-window
// (batch) maths. Species live in the DB (editable in the console) and are
// loaded at startup; everything here is fixed domain knowledge.

import type { Locality, SiteType, Space } from './types';

export const DAY = 864e5;

// Demand grids. PX is the drawn size of one cell.
export const PX = 56;
export interface Grid { lat0: number; lng0: number; cell: number; cols: number; rows: number; }
export type Area = 'city' | 'district' | 'raipur';
export const GRIDS: Record<Area, Grid> = {
  city: { lat0: 21.195, lng0: 81.585, cell: 0.01, cols: 12, rows: 10 },
  // Approximate extent of Raipur district (about 8 km per cell).
  district: { lat0: 20.80, lng0: 81.45, cell: 0.075, cols: 10, rows: 11 },
  // The whole district in small cells, used to group demand in the console.
  raipur: { lat0: 20.80, lng0: 81.45, cell: 0.01, cols: 75, rows: 83 },
};

export const LOCS: Locality[] = [
  { id: 'kabir', en: 'Kabir Nagar', hi: 'कबीर नगर', lat: 21.2810, lng: 81.6680, w: 2 },
  { id: 'mowa', en: 'Mowa', hi: 'मोवा', lat: 21.2680, lng: 81.6560, w: 5 },
  { id: 'devendra', en: 'Devendra Nagar', hi: 'देवेंद्र नगर', lat: 21.2520, lng: 81.6700, w: 7 },
  { id: 'telibandha', en: 'Telibandha', hi: 'तेलीबांधा', lat: 21.2380, lng: 81.6590, w: 8 },
  { id: 'shankar', en: 'Shankar Nagar', hi: 'शंकर नगर', lat: 21.2420, lng: 81.6420, w: 8 },
  { id: 'civil', en: 'Civil Lines', hi: 'सिविल लाइन्स', lat: 21.2440, lng: 81.6290, w: 4 },
  { id: 'sunder', en: 'Sunder Nagar', hi: 'सुंदर नगर', lat: 21.2570, lng: 81.6180, w: 2 },
  { id: 'gudhiyari', en: 'Gudhiyari', hi: 'गुढ़ियारी', lat: 21.2610, lng: 81.6000, w: 2 },
  { id: 'kota', en: 'Kota', hi: 'कोटा', lat: 21.2300, lng: 81.6050, w: 3 },
  { id: 'pandri', en: 'Pandri', hi: 'पंडरी', lat: 21.2290, lng: 81.6330, w: 6 },
  { id: 'rajendra', en: 'Rajendra Nagar', hi: 'राजेंद्र नगर', lat: 21.2300, lng: 81.6470, w: 3 },
  { id: 'avanti', en: 'Avanti Vihar', hi: 'अवंति विहार', lat: 21.2160, lng: 81.6600, w: 4 },
  { id: 'tatibandh', en: 'Tatibandh', hi: 'टाटीबंध', lat: 21.2120, lng: 81.6380, w: 2 },
  { id: 'bhatagaon', en: 'Bhatagaon', hi: 'भाटागांव', lat: 21.2020, lng: 81.6230, w: 2 },
  { id: 'sarona', en: 'Sarona', hi: 'सरोना', lat: 21.2250, lng: 81.6820, w: 3 },
  { id: 'saddu', en: 'Saddu', hi: 'सड्डू', lat: 21.2020, lng: 81.6900, w: 2 },
];
// Rural development blocks of Raipur district, placed at approximately the block town.
export const BLOCKS: Locality[] = [
  { id: 'blk-dharsiwa', en: 'Dharsiwa block', hi: 'धरसीवां विकासखंड', lat: 21.40, lng: 81.66, w: 0 },
  { id: 'blk-tilda', en: 'Tilda block', hi: 'तिल्दा विकासखंड', lat: 21.55, lng: 81.79, w: 0 },
  { id: 'blk-arang', en: 'Arang block', hi: 'आरंग विकासखंड', lat: 21.20, lng: 81.97, w: 0 },
  { id: 'blk-abhanpur', en: 'Abhanpur block', hi: 'अभनपुर विकासखंड', lat: 21.05, lng: 81.74, w: 0 },
];
export const ALL_LOCS = [...LOCS, ...BLOCKS];
export const LOC = (id: string) => ALL_LOCS.find((l) => l.id === id);

// ---- Raipur Development Plan 2031 zoning overlay ---------------------------
// The official DP-2031 land-use sheet comes as 7 plot panels (A–G) that tile
// the whole planning area. Panels B/C/D/E are the central 2×2 block over the
// city core; they are stitched into `core.webp` and drawn under the demand grid
// as a rough, toggleable reference layer. `bounds` are approximate — nudge the
// four numbers until the ring road / localities line up with the grid.
export const DP2031 = {
  core: {
    href: '/dp2031/core.webp',
    // [south, west, north, east] in degrees. Centred on Raipur city centre.
    south: 21.155, west: 81.495, north: 21.315, east: 81.765,
  },
  // Individual full-detail sheets for the zoning-sheet viewer (all 7 panels).
  sheets: [
    { id: 'a', en: 'Panel A · North',        hi: 'पैनल A · उत्तर',          href: '/dp2031/a.webp' },
    { id: 'b', en: 'Panel B · North-west',   hi: 'पैनल B · उत्तर-पश्चिम',    href: '/dp2031/b.webp' },
    { id: 'c', en: 'Panel C · North-east',   hi: 'पैनल C · उत्तर-पूर्व',     href: '/dp2031/c.webp' },
    { id: 'd', en: 'Panel D · City (west)',  hi: 'पैनल D · शहर (पश्चिम)',    href: '/dp2031/d.webp' },
    { id: 'e', en: 'Panel E · City (east)',  hi: 'पैनल E · शहर (पूर्व)',     href: '/dp2031/e.webp' },
    { id: 'f', en: 'Panel F · South',        hi: 'पैनल F · दक्षिण',          href: '/dp2031/f.webp' },
    { id: 'g', en: 'Panel G · South tip',    hi: 'पैनल G · दक्षिण छोर',      href: '/dp2031/g.webp' },
  ],
} as const;

export const inMap = (lat: number, lng: number, g: Grid = GRIDS.city) =>
  lat >= g.lat0 && lat < g.lat0 + g.rows * g.cell && lng >= g.lng0 && lng < g.lng0 + g.cols * g.cell;

export function nearestLoc(lat: number, lng: number): Locality {
  let best = LOCS[0], bd = 1e9;
  LOCS.forEach((l) => {
    const dx = (l.lng - lng) * 0.932, dy = l.lat - lat, d = dx * dx + dy * dy;
    if (d < bd) { bd = d; best = l; }
  });
  return best;
}

export const SITES: SiteType[] = [
  // Scheme is public-land only: new citizen requests record this single type.
  { id: 'public', en: 'Public place', hi: 'सार्वजनिक स्थान' },
  { id: 'park', en: 'Park', hi: 'उद्यान' },
  { id: 'road', en: 'Roadside', hi: 'सड़क किनारा' },
  { id: 'school', en: 'School or college', hi: 'स्कूल या कॉलेज' },
  { id: 'temple', en: 'Temple or community land', hi: 'मंदिर या सामुदायिक भूमि' },
  { id: 'plot', en: 'Open plot', hi: 'खाली भूमि' },
  { id: 'society', en: 'Housing society', hi: 'हाउसिंग सोसायटी' },
];
export const SITE = (id: string) => SITES.find((s) => s.id === id);

export const SPACES: Space[] = [
  { id: 's', cap: 2, en: 'Room for 1–2 trees', hi: '1–2 पेड़ की जगह' },
  { id: 'm', cap: 6, en: 'Room for 3–6 trees', hi: '3–6 पेड़ की जगह' },
  { id: 'l', cap: 20, en: 'Room for 7 or more', hi: '7 या अधिक की जगह' },
];
export const SPACE = (id: string) => SPACES.find((s) => s.id === id);

export const SITE_SP: Record<string, string[]> = {
  park: ['jamun', 'mango', 'amla', 'mahua'],
  road: ['neem', 'karanj', 'gulmohar', 'arjun'],
  school: ['mango', 'neem', 'amla', 'jamun'],
  temple: ['peepal', 'bargad', 'neem', 'mahua'],
  plot: ['jamun', 'arjun', 'karanj', 'mango'],
  society: ['jamun', 'amla', 'gulmohar', 'neem'],
};

export const LANDMARKS: Record<string, string[]> = {
  park: ['Park opposite my house', 'Colony garden near main gate', 'Children’s park by the temple'],
  road: ['Road divider near the chowk', 'Footpath outside the colony', 'Service road by the bus stop'],
  school: ['School playground boundary', 'College campus, back lawn'],
  temple: ['Temple compound, east side', 'Community hall ground'],
  plot: ['Vacant plot beside the nala', 'Open ground behind the market'],
  society: ['Society lawn near gate 2', 'Club house garden'],
};

export const HELP_TYPES = ['water', 'manure', 'guard', 'pest', 'leaning', 'replace', 'stake', 'other'];
export const HELP_PRI: Record<string, string> = {
  guard: 'high', leaning: 'high', pest: 'high', replace: 'medium',
  stake: 'medium', water: 'medium', manure: 'low', other: 'low',
};
export const HELP_SLA: Record<string, number | 'next'> = {
  water: 2, manure: 5, guard: 3, pest: 3, leaning: 2, replace: 'next', stake: 4, other: 5,
};
export const CREWS = ['Crew A (water tanker)', 'Crew B (manure and guards)', 'Crew C (plant protection)'];

export const STC: Record<string, string> = { received: 'info', approved: 'leaf', pit_dug: 'soil', planted: 'good', rejected: 'bad' };
export const CHIPC: Record<string, string> = { thriving: 'good', ok: 'leaf', stressed: 'warn', dying: 'bad', dead: 'bad', silent: '' };
export const DSTATE: Record<string, string> = { thriving: 'Thriving', ok: 'Fine', stressed: 'Stressed', dying: 'Drying up', dead: 'Dead, replace', silent: 'No update 30d+' };
export const PRIC: Record<string, string> = { high: 'bad', medium: 'warn', low: '' };

// ---- planting windows (batches) -------------------------------------------
export function batchFor(ts: number): string {
  const d = new Date(ts), m = d.getMonth(), y = d.getFullYear();
  if (m >= 5 && m <= 10) return 'Jan ' + (y + 1);
  if (m === 11) return 'Jul ' + (y + 1);
  return 'Jul ' + y;
}
export function batchDate(b: string): number {
  const p = b.split(' ');
  return p[0] === 'Jan' ? new Date(+p[1], 0, 15).getTime() : new Date(+p[1], 6, 10).getTime();
}
export function cutoff(b: string): number {
  const p = b.split(' ');
  return p[0] === 'Jan' ? new Date(+p[1] - 1, 10, 30, 23, 59).getTime() : new Date(+p[1], 4, 31, 23, 59).getTime();
}
export function windows(from: number, n: number): string[] {
  const out: string[] = [];
  for (let y = new Date(from).getFullYear(); out.length < n && y < 2100; y++) {
    ['Jan', 'Jul'].forEach((m) => {
      const b = m + ' ' + y;
      if (batchDate(b) > from - 20 * DAY && out.length < n) out.push(b);
    });
  }
  return out;
}
export const nextWindow = (now: number) => windows(now, 1)[0];
export function longBatch(b: string): string {
  const p = b.split(' ');
  return (p[0] === 'Jan' ? 'January ' : 'July ') + p[1];
}
export function hiBatch(b: string): string {
  const p = b.split(' ');
  return (p[0] === 'Jan' ? 'जनवरी ' : 'जुलाई ') + p[1];
}

// Cities the console can be switched between. The project covers Raipur only;
// another city would need its own localities and map grid added here.
export const CITIES = [
  { id: 'raipur', en: 'Raipur', hi: 'रायपुर', locs: ALL_LOCS },
];
