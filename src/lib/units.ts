import type { AdvisorInput, Lang } from '../types';

export const HECTARE_TO_ACRE = 2.47105;
export const ACRE_M2 = 4046.86;

export function toAcres(input: Pick<AdvisorInput, 'area' | 'unit' | 'bighaToAcre'>): number {
  const a = parseFloat(input.area);
  if (!isFinite(a) || a <= 0) return 0;
  if (input.unit === 'hectare') return a * HECTARE_TO_ACRE;
  if (input.unit === 'bigha') {
    const f = parseFloat(input.bighaToAcre);
    return a * (isFinite(f) && f > 0 ? f : 0.625);
  }
  return a;
}

const locale = (lang: Lang) => `${lang}-IN`;

export function fmtNum(n: number, lang: Lang, maxFrac = 0): string {
  if (!isFinite(n)) return '-';
  return new Intl.NumberFormat(locale(lang), { maximumFractionDigits: maxFrac }).format(n);
}

export function fmtMoney(n: number, lang: Lang): string {
  if (!isFinite(n)) return '-';
  const sign = n < 0 ? '-' : '';
  return `${sign}₹${new Intl.NumberFormat(locale(lang), { maximumFractionDigits: 0 }).format(Math.abs(Math.round(n)))}`;
}

export function fmtDate(iso: string, lang: Lang, withYear = true): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(locale(lang), { day: 'numeric', month: 'short', ...(withYear ? { year: 'numeric' } : {}) });
}

export function fmtMonth(month: number, lang: Lang): string {
  return new Date(2024, month - 1, 1).toLocaleDateString(locale(lang), { month: 'long' });
}

export function addDays(iso: string, days: number): string {
  const d = new Date(iso);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

/** Parse a number typed by a farmer: ignores commas and spaces ("50,000" -> 50000). */
export function num(v: string | number | null | undefined): number {
  return parseFloat(String(v ?? '').replace(/[,\s]/g, ''));
}

export const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
