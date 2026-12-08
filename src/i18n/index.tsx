import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Lang } from '../types';
import { LANGS } from '../types';
import { load, save } from '../lib/storage';
import { STATES } from '../data/states';
import enUi from './en/ui';
import enKb from './en/kb';
import enArticles from './en/articles';
import hiUi from './hi/ui';
import hiKb from './hi/kb';
import hiArticles from './hi/articles';
import knUi from './kn/ui';
import knKb from './kn/kb';
import knArticles from './kn/articles';

type AnyDict = Record<string, unknown>;
const DICTS: Record<Lang, AnyDict> = {
  en: { ...enUi, ...enKb, articles: enArticles },
  hi: { ...hiUi, ...hiKb, articles: hiArticles },
  kn: { ...knUi, ...knKb, articles: knArticles },
};

export type Vars = Record<string, string | number>;

function lookup(dict: AnyDict, path: string): unknown {
  let cur: unknown = dict;
  for (const part of path.split('.')) {
    if (cur && typeof cur === 'object' && part in (cur as AnyDict)) cur = (cur as AnyDict)[part];
    else return undefined;
  }
  return cur;
}

function translate(lang: Lang, key: string, vars?: Vars): string {
  if (key.startsWith('states.')) {
    const st = STATES.find((s) => s.code === key.slice(7));
    if (st) return lang === 'en' ? st.name : st.local[lang];
  }
  let v = lookup(DICTS[lang], key);
  if (typeof v !== 'string') {
    if (import.meta.env.DEV) console.warn(`[i18n] missing ${lang}:${key}`);
    v = lookup(DICTS.en, key);
    if (typeof v !== 'string') return key;
  }
  let s = v as string;
  if (vars) {
    s = s.replace(/\{(\w+)\}/g, (m, name) => {
      if (!(name in vars)) return m;
      const val = vars[name];
      if (typeof val === 'string' && val.startsWith('@')) return translate(lang, val.slice(1));
      return String(val);
    });
  }
  return s;
}

interface I18nCtx {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string, vars?: Vars) => string;
  get: <T = unknown>(key: string) => T;
}

const Ctx = createContext<I18nCtx | null>(null);

function initialLang(): Lang {
  const saved = load<string>('gp.lang', '');
  return (LANGS as string[]).includes(saved) ? (saved as Lang) : 'en';
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang);
  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    save('gp.lang', l);
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = `${translate(lang, 'brand.name')} | ${translate(lang, 'brand.tagline')}`;
  }, [lang]);
  const value = useMemo<I18nCtx>(() => ({
    lang,
    setLang,
    t: (key, vars) => translate(lang, key, vars),
    get: <T,>(key: string) => (lookup(DICTS[lang], key) ?? lookup(DICTS.en, key)) as T,
  }), [lang, setLang]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useI18n outside provider');
  return c;
}

/** Translate a reason/explanation var that may reference another key with "@". */
export { translate };
