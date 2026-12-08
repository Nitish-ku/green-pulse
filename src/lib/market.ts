import type { AiDiagnosis, CropId, Lang, SymptomId } from '../types';
import { fetchJson } from './net';

/** AGMARKNET commodity names, used by the optional live mandi API route. */
export const AGMARK_NAME: Record<CropId, string> = {
  rice: 'Paddy(Dhan)(Common)', wheat: 'Wheat', maize: 'Maize', ragi: 'Ragi (Finger Millet)', jowar: 'Jowar(Sorghum)',
  bajra: 'Bajra(Pearl Millet/Cumbu)', tur: 'Arhar (Tur/Red Gram)(Whole)', chickpea: 'Bengal Gram(Gram)(Whole)',
  moong: 'Green Gram (Moong)(Whole)', groundnut: 'Groundnut', soybean: 'Soyabean', mustard: 'Mustard', cotton: 'Cotton',
  sugarcane: 'Sugarcane', tomato: 'Tomato', onion: 'Onion', chilli: 'Dry Chillies', potato: 'Potato',
};

export interface Capabilities { gemini: boolean; mandi: boolean }
let capsPromise: Promise<Capabilities> | null = null;

/** Optional server features. On a plain static deploy (no keys) both are false and the app works fully without them. */
export function getCapabilities(): Promise<Capabilities> {
  if (!capsPromise) {
    capsPromise = fetchJson<Capabilities>('/api/status', { retries: 0, timeoutMs: 5000 })
      .then((c) => ({ gemini: c?.gemini === true, mandi: c?.mandi === true }))
      .catch(() => ({ gemini: false, mandi: false }));
  }
  return capsPromise;
}

export interface MandiRecord { market: string; district: string; min: number; max: number; modal: number; date: string }

export async function fetchMandi(crop: CropId, stateName: string): Promise<MandiRecord[]> {
  const url = `/api/mandi?commodity=${encodeURIComponent(AGMARK_NAME[crop])}&state=${encodeURIComponent(stateName)}`;
  const r = await fetchJson<{ records: MandiRecord[] }>(url, { retries: 1 });
  return Array.isArray(r.records) ? r.records.filter((x) => x.modal > 0) : [];
}

export async function aiDiagnose(args: {
  image: string; lang: Lang; crop: string; symptoms: SymptomId[]; notes: string;
}): Promise<AiDiagnosis> {
  const r = await fetchJson<AiDiagnosis & { error?: string }>('/api/ai-diagnose', {
    retries: 0,
    timeoutMs: 60000,
    init: { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(args) },
  });
  if (r.error || typeof r.isPlant !== 'boolean') throw new Error(r.error || 'invalid');
  return r;
}
