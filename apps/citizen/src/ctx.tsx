import React, { createContext, useContext, useState } from 'react';
import type { Lang } from '@shared/types';
import { makeT } from '@shared/i18n';

interface LangCtx {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (k: string, n?: number | string) => string;
  nm: (o: { en: string; hi: string }) => string;
}
const Ctx = createContext<LangCtx | null>(null);

export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>('en');
  const t = makeT(lang);
  const nm = (o: { en: string; hi: string }) => (lang === 'hi' ? o.hi : o.en);
  return <Ctx.Provider value={{ lang, setLang, t, nm }}>{children}</Ctx.Provider>;
}
export function useLang(): LangCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error('useLang needs LangProvider');
  return v;
}
