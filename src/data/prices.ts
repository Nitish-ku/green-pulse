import type { CropId, PriceInfo } from '../types';

/**
 * Reference prices, Rs per quintal.
 * MSP: Government of India Minimum Support Prices (CACP recommendation, approved by CCEA).
 *   Kharif crops: Kharif Marketing Season 2025-26 (announced May 2025).
 *   Rabi crops: Rabi Marketing Season 2026-27 (announced October 2025).
 * FRP: Fair and Remunerative Price for sugarcane, sugar season 2025-26.
 * Indicative: crops without MSP. These are NOT live prices; they are typical modal ranges used only
 * as a starting estimate, and the farmer is asked to confirm or enter their local selling price.
 */
type RefPrice = Omit<PriceInfo, 'low' | 'high'> & { low?: number; high?: number };

export const REFERENCE_PRICES: Record<CropId, RefPrice> = {
  rice: { kind: 'msp', modal: 2369, sourceKey: 'mspKharif', date: 'KMS 2025-26' },
  maize: { kind: 'msp', modal: 2400, sourceKey: 'mspKharif', date: 'KMS 2025-26' },
  ragi: { kind: 'msp', modal: 4886, sourceKey: 'mspKharif', date: 'KMS 2025-26' },
  jowar: { kind: 'msp', modal: 3699, sourceKey: 'mspKharif', date: 'KMS 2025-26' },
  bajra: { kind: 'msp', modal: 2775, sourceKey: 'mspKharif', date: 'KMS 2025-26' },
  tur: { kind: 'msp', modal: 8000, sourceKey: 'mspKharif', date: 'KMS 2025-26' },
  moong: { kind: 'msp', modal: 8768, sourceKey: 'mspKharif', date: 'KMS 2025-26' },
  groundnut: { kind: 'msp', modal: 7263, sourceKey: 'mspKharif', date: 'KMS 2025-26' },
  soybean: { kind: 'msp', modal: 5328, sourceKey: 'mspKharif', date: 'KMS 2025-26' },
  cotton: { kind: 'msp', modal: 7710, sourceKey: 'mspKharif', date: 'KMS 2025-26' },
  wheat: { kind: 'msp', modal: 2585, sourceKey: 'mspRabi', date: 'RMS 2026-27' },
  chickpea: { kind: 'msp', modal: 5875, sourceKey: 'mspRabi', date: 'RMS 2026-27' },
  mustard: { kind: 'msp', modal: 6200, sourceKey: 'mspRabi', date: 'RMS 2026-27' },
  sugarcane: { kind: 'frp', modal: 355, low: 355, high: 400, sourceKey: 'frp', date: '2025-26' },
  tomato: { kind: 'indicative', modal: 1200, low: 600, high: 2500, sourceKey: 'indicative', date: '2025' },
  onion: { kind: 'indicative', modal: 1500, low: 800, high: 3000, sourceKey: 'indicative', date: '2025' },
  chilli: { kind: 'indicative', modal: 13000, low: 9000, high: 18000, sourceKey: 'indicative', date: '2025' },
  potato: { kind: 'indicative', modal: 1200, low: 800, high: 2000, sourceKey: 'indicative', date: '2025' },
};

export function referencePrice(crop: CropId, override?: number): PriceInfo {
  if (override && override > 0) {
    return { kind: 'user', modal: override, low: Math.round(override * 0.85), high: Math.round(override * 1.15), sourceKey: 'user', date: '' };
  }
  const r = REFERENCE_PRICES[crop];
  const low = r.low ?? Math.round(r.modal * 0.9);
  const high = r.high ?? Math.round(r.modal * 1.1);
  return { ...r, low, high };
}

/** Fertilizer retail prices (Rs per kg), subsidised MRP, 2025. */
export const FERT_PRICE = {
  urea: 5.93, // Rs 266.50 per 45 kg bag
  dap: 27, // Rs 1,350 per 50 kg bag
  mop: 34, // approx Rs 1,700 per 50 kg bag
  gypsum: 4,
  fymPerTonne: 1200,
  vermicompostPerTonne: 7000,
};

/** Irrigation system setup cost per acre (Rs), before PMKSY subsidy. Indicative. */
export const IRRIGATION_SETUP: Record<'drip' | 'sprinkler' | 'furrow' | 'flood' | 'rainfed', number> = {
  drip: 45000,
  sprinkler: 22000,
  furrow: 1500,
  flood: 0,
  rainfed: 0,
};
