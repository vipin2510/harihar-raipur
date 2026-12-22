// With no login, a per-browser id stands in for "the signed-in citizen".
// It scopes "My applications" and "My trees" to this device.
const KEY = 'harihar-device-id';

export function deviceId(): string {
  try {
    let id = localStorage.getItem(KEY);
    if (!id) {
      id = 'dev-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem(KEY, id);
    }
    return id;
  } catch {
    return 'dev-anon';
  }
}

const NAME_KEY = 'harihar-name';
const PHONE_KEY = 'harihar-phone';
export function savedName(): string { try { return localStorage.getItem(NAME_KEY) || ''; } catch { return ''; } }
export function savedPhone(): string { try { return localStorage.getItem(PHONE_KEY) || ''; } catch { return ''; } }
export function rememberCitizen(name: string, phone: string) {
  try { localStorage.setItem(NAME_KEY, name); localStorage.setItem(PHONE_KEY, phone); } catch { /* ignore */ }
}
