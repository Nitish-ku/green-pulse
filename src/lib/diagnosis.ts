import type { CropId, Diagnosis, DiagnosisCandidate, ImageSignals, SymptomId, WeatherData } from '../types';
import { DISEASES, type DiseaseData } from '../data/diseases';

export const MAX_CONFIDENCE = 0.85; // a symptom-based assessment is never certain
export const RELIABLE_MIN = 0.5;

export function weatherFavours(d: DiseaseData, w: WeatherData | null): boolean | null {
  if (!w) return null;
  const hum = w.now.humidity;
  const t = (w.days[0]?.tMax + w.days[0]?.tMin) / 2 || w.now.temp;
  const rain7 = w.days.reduce((a, x) => a + (x.rain || 0), 0);
  switch (d.favours) {
    case 'humidCool': return hum >= 75 && t >= 10 && t <= 24;
    case 'humidWarm': return hum >= 75 && t >= 22 && t <= 34;
    case 'dryHot': return hum < 55 && t >= 27;
    case 'wet': return rain7 >= 30 || hum >= 90;
    default: return null;
  }
}

export function scoreCandidates(
  cropId: CropId, symptoms: SymptomId[], weather: WeatherData | null, imageWarnings: string[],
): DiagnosisCandidate[] {
  const S = new Set(symptoms);
  const pool = DISEASES.filter((d) => d.crops === 'all' || d.crops.includes(cropId));
  const out = pool.map((d) => {
    const signKeys = Object.keys(d.signs) as SymptomId[];
    const totalW = signKeys.reduce((a, k) => a + (d.signs[k] || 0), 0);
    const matched = signKeys.filter((k) => S.has(k));
    const matchedW = matched.reduce((a, k) => a + (d.signs[k] || 0), 0);
    const recall = totalW ? matchedW / totalW : 0;
    const precision = S.size ? matched.length / S.size : 0;
    let c = 0.55 * precision + 0.45 * recall;
    if (!d.key.some((k) => S.has(k))) c *= 0.55;
    c *= d.crops === 'all' ? 0.95 : 1.05;
    const fav = weatherFavours(d, weather);
    if (fav === true) c += 0.04;
    if (fav === false) c -= 0.04;
    if (S.size <= 1) c = Math.min(c, 0.45);
    if (imageWarnings.includes('blurry') || imageWarnings.includes('dim')) c *= 0.9;
    c = Math.max(0, Math.min(MAX_CONFIDENCE, c));
    return { id: d.id, confidence: Math.round(c * 100) / 100, matched, missing: signKeys.filter((k) => !S.has(k) && (d.signs[k] || 0) >= 2) };
  });
  return out.filter((c) => c.matched.length > 0).sort((a, b) => b.confidence - a.confidence);
}

export function severityFrom(signals: ImageSignals | null, symptoms: SymptomId[]): Diagnosis['severity'] {
  if (!signals) return null;
  let sev: Diagnosis['severity'] = signals.affectedFrac < 0.1 ? 'mild' : signals.affectedFrac < 0.3 ? 'moderate' : 'severe';
  const serious: SymptomId[] = ['wilting', 'wiltGreen', 'stemRot', 'rootRot', 'deadHeart', 'redStem'];
  if (sev === 'mild' && symptoms.some((s) => serious.includes(s))) sev = 'moderate';
  return sev;
}

export function diagnose(args: {
  cropId: CropId; symptoms: SymptomId[]; signals: ImageSignals | null; weather: WeatherData | null; imageWarnings: string[];
}): Pick<Diagnosis, 'reliable' | 'top' | 'alternatives' | 'severity' | 'weatherFavourable'> {
  const cands = scoreCandidates(args.cropId, args.symptoms, args.weather, args.imageWarnings);
  const top = cands[0] || null;
  const second = cands[1];
  const isReliable = (a: DiagnosisCandidate | null, b?: DiagnosisCandidate) => !!a && a.confidence >= RELIABLE_MIN && (!b || a.confidence - b.confidence >= 0.08 || a.confidence >= 0.7);
  // Weather may reorder or nudge scores, but it can never turn an unreliable result into a reliable one.
  const base = args.weather ? scoreCandidates(args.cropId, args.symptoms, null, args.imageWarnings) : cands;
  const reliable = isReliable(top, second) && !!base[0] && base[0].id === top!.id && isReliable(base[0], base[1]);
  const d = top ? DISEASES.find((x) => x.id === top.id)! : null;
  return {
    reliable,
    top,
    alternatives: cands.slice(1, 4).filter((c) => c.confidence >= 0.2),
    severity: severityFrom(args.signals, args.symptoms),
    weatherFavourable: d ? weatherFavours(d, args.weather) : null,
  };
}
