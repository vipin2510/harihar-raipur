// Domain types shared by the citizen app and the Van Vibhag console.

export type ReqStatus = 'received' | 'approved' | 'pit_dug' | 'planted' | 'rejected';
export type TreeCond = 'thriving' | 'ok' | 'stressed' | 'dying' | 'dead';
export type TreeState = TreeCond | 'silent';
export type HelpStatus = 'open' | 'assigned' | 'resolved';
export type UpdateBy = 'citizen' | 'dept';
export type Lang = 'en' | 'hi';

export interface Species {
  id: string;
  en: string;
  hi: string;
  sci: string;
  use_en: string;
  use_hi: string;
  spacing_m: number;
  rate: number;
  h0: number;
  active: boolean;
  sort: number;
}

export interface Locality { id: string; en: string; hi: string; lat: number; lng: number; w: number; }
export interface SiteType { id: string; en: string; hi: string; }
export interface Space { id: string; cap: number; en: string; hi: string; }

export interface ReqItem { species: string; qty: number; }

export interface Request {
  id: string;
  code: string;
  created_at: string;
  name: string;
  phone: string;
  loc: string;
  site: string;
  space: string;
  addr: string;
  lat: number;
  lng: number;
  total: number;
  batch: string;
  status: ReqStatus;
  planted_on: string | null;
  approved_on: string | null;
  device_id: string | null;
  items: ReqItem[];
}

export interface TreeUpdate {
  id: string;
  tree_id: string;
  ts: string;
  height_cm: number;
  cond: TreeCond;
  note: string;
  by: UpdateBy;
  photo: string | null;
}

export interface Tree {
  id: string;
  code: string;
  request_id: string | null;
  species: string;
  loc: string;
  lat: number;
  lng: number;
  owner: string;
  device_id: string | null;
  planted_on: string;
  updates: TreeUpdate[];
}

export interface HelpRequest {
  id: string;
  code: string;
  tree_id: string;
  type: string;
  note: string;
  photo: string | null;
  urgent: boolean;
  phone: string;
  created_at: string;
  status: HelpStatus;
  assignee: string | null;
  resolved_note: string | null;
  resolved_on: string | null;
  device_id: string | null;
}

export interface Params {
  buffer: number;
  pits_per_day: number;
  manure_kg: number;
  manure_rate: number;
  guard_cost: number;
  labour_rate: number;
}
