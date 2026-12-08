import type { CropRecommendation } from '../types';
import { CROPS } from '../data/crops';
import { addDays } from './units';

export interface CalEvent {
  date: string;
  key: string; // i18n key under calendar.*
  vars?: Record<string, string | number>;
  kind: 'prep' | 'sow' | 'fert' | 'irr' | 'care' | 'harvest';
}

export function buildCalendar(rec: CropRecommendation): CalEvent[] {
  const crop = CROPS[rec.cropId];
  const s = rec.sowStart;
  const A = rec.economics.areaAcres;
  const ev: CalEvent[] = [
    { date: addDays(s, -15), key: 'landPrep', kind: 'prep' },
    { date: s, key: 'sowing', kind: 'sow' },
  ];
  for (const sp of rec.economics.fertilizer.splits) {
    if (sp.das === 0 || sp.ureaKg <= 0) continue;
    ev.push({ date: addDays(s, sp.das), key: 'topDress', vars: { kg: Math.round(sp.ureaKg * A), stage: `@stages.${sp.stage}` }, kind: 'fert' });
  }
  if (rec.economics.irrigationMethod !== 'rainfed') {
    for (const st of crop.criticalStages) {
      const das = crop.stages.find((x) => x.key === st)?.das;
      if (das !== undefined) ev.push({ date: addDays(s, das), key: 'criticalIrr', vars: { stage: `@stages.${st}` }, kind: 'irr' });
    }
  }
  ev.push({ date: addDays(s, 20), key: 'weeding', kind: 'care' });
  ev.push({ date: addDays(s, 40), key: 'weeding', kind: 'care' });
  for (let d = 14; d < crop.durationDays[0]; d += 14) ev.push({ date: addDays(s, d), key: 'scouting', kind: 'care' });
  ev.push({ date: addDays(s, crop.durationDays[0]), key: 'harvest', kind: 'harvest' });
  return ev.sort((a, b) => a.date.localeCompare(b.date));
}
