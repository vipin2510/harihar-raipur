import React, { createContext, useContext, useEffect, useState } from 'react';
import { I18N } from '@shared/i18n';
import { CITIES, LOC, longBatch, hiBatch, DSTATE, CREWS } from '@shared/reference';
import type { Lang } from '@shared/types';

const DSTATE_HI: Record<string, string> = { thriving: 'बहुत अच्छा', ok: 'ठीक', stressed: 'कमज़ोर', dying: 'सूख रहा', dead: 'सूख गया, बदलें', silent: '30+ दिन से खबर नहीं' };
const CREWS_HI = ['टीम A (पानी टैंकर)', 'टीम B (खाद और गार्ड)', 'टीम C (पौध संरक्षण)'];

function make(lang: Lang) {
  const hi = lang === 'hi';
  const day = (t: string | number, year?: boolean) =>
    new Date(t).toLocaleDateString(hi ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short', ...(year ? { year: 'numeric' } : {}) });
  return {
    lang, hi,
    tx: (en: string, h: string) => (hi ? h : en),
    nm: (o?: { en: string; hi: string }) => (o ? (hi ? o.hi : o.en) : ''),
    loc: (id: string) => { const l = LOC(id); return l ? (hi ? l.hi : l.en) : id; },
    word: (key: string) => I18N[lang][key] || I18N.en[key] || key,
    date: (t: string | number) => day(t, true),
    short: (t: string | number) => day(t),
    ago: (n: number) => (n <= 0 ? (hi ? 'आज' : 'today') : hi ? `${n} दिन पहले` : n === 1 ? '1 day ago' : `${n} days ago`),
    batch: (b: string) => (hi ? hiBatch(b) : longBatch(b)),
    cond: (s: string) => (hi ? DSTATE_HI[s] : DSTATE[s]),
    // the English crew name is what the database stores; only the label changes
    crew: (c: string) => { const i = CREWS.indexOf(c); return hi && i >= 0 ? CREWS_HI[i] : c; },
  };
}

type Ctx = ReturnType<typeof make> & {
  setLang: (l: Lang) => void;
  city: (typeof CITIES)[number];
  setCity: (id: string) => void;
};
const Context = createContext<Ctx | null>(null);

function stored(key: string, fallback: string) {
  try { return localStorage.getItem(key) || fallback; } catch { return fallback; }
}

export function LangProvider({ children }: { children: React.ReactNode }) {
  // same key as the citizen app, so one choice covers both
  const [lang, setLang] = useState<Lang>(() => (stored('harihar-lang', 'en') === 'hi' ? 'hi' : 'en'));
  const [cityId, setCity] = useState(() => stored('harihar-city', CITIES[0].id));
  const city = CITIES.find((c) => c.id === cityId) || CITIES[0];
  useEffect(() => {
    try { localStorage.setItem('harihar-lang', lang); localStorage.setItem('harihar-city', city.id); } catch { /* ignore */ }
    document.documentElement.lang = lang;
  }, [lang, city.id]);
  return <Context.Provider value={{ ...make(lang), setLang, city, setCity }}>{children}</Context.Provider>;
}

export function useL(): Ctx {
  const v = useContext(Context);
  if (!v) throw new Error('useL needs LangProvider');
  return v;
}
