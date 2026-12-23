// Weak-network support for citizens: applications wait on the phone until they
// can be sent, and the last seen data is available without a connection.
import type { NewRequest } from './api';

export const isNetworkError = (e: any) =>
  !navigator.onLine || /fetch|network|load failed/i.test(e?.message || '');

export function newId(): string {
  if (crypto.randomUUID) return crypto.randomUUID();
  return '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) =>
    (Number(c) ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (Number(c) / 4)))).toString(16));
}

function load<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem(key) || '') as T; } catch { return fallback; }
}
function save(key: string, value: unknown): boolean {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
}

const QUEUE = 'harihar-pending';
export const pendingRequests = () => load<NewRequest[]>(QUEUE, []);
export const queueRequest = (r: NewRequest) => save(QUEUE, [...pendingRequests().filter((x) => x.id !== r.id), r]);
export const unqueueRequest = (id: string) => save(QUEUE, pendingRequests().filter((x) => x.id !== id));

const CACHE = 'harihar-cache';
export const saveCache = (data: unknown) => save(CACHE, data);
export const loadCache = <T>() => load<T | null>(CACHE, null);

/** Lets the app itself open without a connection (production builds only). */
export function registerServiceWorker() {
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}); });
  }
}
