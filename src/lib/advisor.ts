import type {
  AdvisorInput, ClimateData, CropId, CropPlan, CropRecommendation, FactorScores, GeoPlace, ReasonItem, Season,
} from '../types';
import { CROPS, CROP_IDS, type CropData } from '../data/crops';
import { SEASON_MONTHS, stateByCode } from '../data/states';
import { computeEconomics } from './economics';
import { clamp, num, toAcres, uid } from './units';

/** Strips commas and spaces from every number field so "50,000" means 50000 everywhere. */
export function normalizeInput(i: AdvisorInput): AdvisorInput {
  const n = (v: string) => { const x = num(v); return v.trim() && isFinite(x) ? String(x) : v.trim(); };
  return {
    ...i, area: n(i.area), bighaToAcre: n(i.bighaToAcre), ph: n(i.ph), budget: n(i.budget), fallowMonths: n(i.fallowMonths),
    prevYield: n(i.prevYield), prevProblems: Array.isArray(i.prevProblems) ? i.prevProblems : [],
  };
}

export function autoSeason(date = new Date()): Season {
  const m = date.getMonth() + 1;
  if (m >= 2 && m <= 4) return 'zaid';
  if (m >= 5 && m <= 9) return 'kharif';
  return 'rabi';
}

function inWindow(month: number, w: [number, number]) {
  const [a, b] = w;
  return a <= b ? month >= a && month <= b : month >= a || month <= b;
}

/** Next sowing date inside the crop's window for the season (today if already inside it). */
export function nextSowDate(crop: CropData, season: Season, today = new Date()): string {
  const w = crop.sowWindow[season];
  if (!w) return today.toISOString().slice(0, 10);
  const m = today.getMonth() + 1;
  if (inWindow(m, w)) return today.toISOString().slice(0, 10);
  let y = today.getFullYear();
  if (w[0] < m) y += 1;
  return new Date(Date.UTC(y, w[0] - 1, 1)).toISOString().slice(0, 10);
}

function seasonStats(climate: ClimateData | null, season: Season) {
  if (!climate) return { temp: null as number | null, rain: null as number | null };
  const months = SEASON_MONTHS[season];
  const temp = months.reduce((a, m) => a + climate.monthlyTemp[m - 1], 0) / months.length;
  const rain = months.reduce((a, m) => a + climate.monthlyRain[m - 1], 0);
  return { temp: Math.round(temp * 10) / 10, rain: Math.round(rain) };
}

function climateScore(crop: CropData, t: number | null) {
  if (t === null) return 0.7;
  const [o1, o2] = crop.tempOpt;
  const [l1, l2] = crop.tempLimit;
  if (t >= o1 && t <= o2) return 1;
  if (t < o1 && t >= l1) return 1 - 0.6 * ((o1 - t) / (o1 - l1));
  if (t > o2 && t <= l2) return 1 - 0.6 * ((t - o2) / (l2 - o2));
  return 0.15;
}

const IRR_POTENTIAL = { low: 150, moderate: 450, high: 1200 } as const;

function waterScore(crop: CropData, input: AdvisorInput, rain: number | null) {
  let irr: number = IRR_POTENTIAL[input.water];
  if (input.system === 'rainfed') irr = 50;
  if (input.source === 'rainwater') irr = Math.min(irr, 300);
  const effRain = rain === null ? crop.waterNeedMm * 0.25 : rain * 0.6;
  const ratio = (irr + effRain) / crop.waterNeedMm;
  let s = ratio >= 1 ? 1 : Math.pow(Math.max(ratio, 0), 1.3);
  if (!crop.rainfedOk && irr <= 50) s *= 0.5;
  if (rain !== null && rain > crop.waterNeedMm * 2.5 && crop.disadv.includes('waterlogSensitive')) s *= 0.85;
  return clamp(s);
}

function phScore(crop: CropData, phStr: string) {
  const ph = parseFloat(phStr);
  if (!isFinite(ph) || ph <= 0 || ph > 14) return { s: 0.8, ph: null as number | null };
  const [a, b] = crop.ph;
  if (ph >= a && ph <= b) return { s: 1, ph };
  const dist = ph < a ? a - ph : ph - b;
  return { s: clamp(1 - 0.3 * dist, 0.1, 1), ph };
}

const SOLANACEOUS: CropId[] = ['tomato', 'potato', 'chilli'];

function rotationScore(crop: CropData, input: AdvisorInput): { s: number; reasons: ReasonItem[] } {
  const reasons: ReasonItem[] = [];
  let s = 0.75;
  const prev = input.prevCrop;
  if (prev !== 'none' && prev !== 'other' && prev !== 'unknown') {
    const p = CROPS[prev];
    if (prev === crop.id) {
      s = 0.25;
      reasons.push({ key: 'rotationSame', vars: { prev: `@crops.${prev}.name` }, positive: false });
    } else if (SOLANACEOUS.includes(prev) && SOLANACEOUS.includes(crop.id)) {
      s = 0.35;
      reasons.push({ key: 'rotationFamily', vars: { prev: `@crops.${prev}.name` }, positive: false });
    } else if (p.family === crop.family) {
      s = 0.55;
      reasons.push({ key: 'rotationFamily', vars: { prev: `@crops.${prev}.name` }, positive: false });
    } else if (!p.legume && crop.legume) {
      s = 1;
      reasons.push({ key: 'rotationLegume', vars: { prev: `@crops.${prev}.name` }, positive: true });
    } else if (p.legume && !crop.legume) {
      s = 0.95;
      reasons.push({ key: 'rotationAfterLegume', vars: { prev: `@crops.${prev}.name` }, positive: true });
    } else {
      s = 0.8;
      reasons.push({ key: 'rotationOk', vars: { prev: `@crops.${prev}.name` }, positive: true });
    }
  }
  const months = parseFloat(input.fallowMonths);
  if (isFinite(months) && months >= 6) {
    s = clamp(s + 0.05);
    if (crop.legume) reasons.push({ key: 'fallowLegume', positive: true });
  }
  for (const pr of input.prevProblems) {
    if ((pr === 'wilt' || pr === 'nematode' || pr === 'virus') && crop.susceptibleTo.includes(pr)) {
      s *= 0.6;
      reasons.push({ key: 'carryoverRisk', vars: { problem: `@advisor.problems.${pr}` }, positive: false });
    }
    if ((pr === 'fungal' || pr === 'bacterial') && prev !== 'none' && prev !== 'other' && prev !== 'unknown' && CROPS[prev].family === crop.family) {
      s *= 0.8;
      reasons.push({ key: 'carryoverRisk', vars: { problem: `@advisor.problems.${pr}` }, positive: false });
    }
  }
  return { s: clamp(s), reasons };
}

function durationScore(crop: CropData, pref: AdvisorInput['duration']) {
  if (pref === 'any' || pref === crop.durationClass) return 1;
  const order = ['short', 'medium', 'long'];
  return Math.abs(order.indexOf(pref) - order.indexOf(crop.durationClass)) === 1 ? 0.55 : 0.2;
}

const BASE_WEIGHTS: Record<keyof Omit<FactorScores, 'season'>, number> = {
  climate: 0.16, water: 0.14, soil: 0.13, ph: 0.05, rotation: 0.1, region: 0.08, budget: 0.07, duration: 0.06, profit: 0.09, objective: 0.12,
};

export interface PlanContext {
  place: GeoPlace | null;
  climate: ClimateData | null;
  weatherSummary: CropPlan['weatherSummary'];
}

export function generatePlan(rawInput: AdvisorInput, ctx: PlanContext, priceOverrides: CropPlan['priceOverrides'] = {}): CropPlan {
  const input = normalizeInput(rawInput);
  const areaAcres = toAcres(input);
  const seasonAuto = input.season === 'auto';
  const season: Season = seasonAuto ? autoSeason() : (input.season as Season);
  const { temp, rain } = seasonStats(ctx.climate, season);
  const missing: string[] = [];
  if (!ctx.climate) missing.push('climate');
  else if (ctx.climate.source === 'state-baseline') missing.push('climateBaseline');
  if (input.soilType === 'unknown') missing.push('soilType');
  if (!input.ph.trim()) missing.push('ph');
  if (input.nitrogen === 'unknown' && input.phosphorus === 'unknown' && input.potassium === 'unknown') missing.push('npk');
  if (input.prevCrop === 'unknown') missing.push('prevCrop');
  if (!(parseFloat(input.budget) > 0)) missing.push('budget');

  const eligible = CROP_IDS.filter((id) => CROPS[id].seasons.includes(season));
  const budget = parseFloat(input.budget);
  const st = stateByCode(input.state);

  type Draft = { id: CropId; f: FactorScores; reasons: ReasonItem[]; yf: number; est: boolean; late: boolean };
  const drafts: Draft[] = eligible.map((id) => {
    const crop = CROPS[id];
    const reasons: ReasonItem[] = [];
    const climate = climateScore(crop, temp);
    const water = waterScore(crop, input, rain);
    const soil = input.soilType === 'unknown' ? 0.65 : crop.soils[input.soilType];
    const ph = phScore(crop, input.ph);
    const rot = rotationScore(crop, input);
    const region = crop.states.includes(input.state) ? 1 : 0.6;
    const duration = durationScore(crop, input.duration);

    // Crops whose sowing window for this season has already closed are pushed down the list.
    const daysToSow = Math.round((Date.parse(nextSowDate(crop, season)) - Date.parse(new Date().toISOString().slice(0, 10))) / 86400000);
    const late = daysToSow > 45;
    if (late) reasons.push({ key: 'sowLate', vars: { days: daysToSow }, positive: false });
    else reasons.push({ key: 'seasonFit', vars: { season: `@advisor.seasons.${season}` }, positive: true });
    if (temp !== null) {
      if (climate >= 0.85) reasons.push({ key: 'climateGood', vars: { temp }, positive: true });
      else if (climate < 0.55) reasons.push({ key: 'climatePoor', vars: { temp, min: crop.tempOpt[0], max: crop.tempOpt[1] }, positive: false });
    }
    if (input.soilType !== 'unknown') {
      if (soil >= 0.85) reasons.push({ key: 'soilGood', vars: { soil: `@advisor.soils.${input.soilType}` }, positive: true });
      else if (soil < 0.55) reasons.push({ key: 'soilPoor', vars: { soil: `@advisor.soils.${input.soilType}` }, positive: false });
    }
    if (ph.ph !== null) {
      if (ph.s >= 1) reasons.push({ key: 'phGood', vars: { ph: ph.ph }, positive: true });
      else reasons.push({ key: 'phPoor', vars: { ph: ph.ph, min: crop.ph[0], max: crop.ph[1] }, positive: false });
    }
    if (water >= 0.85) reasons.push({ key: crop.waterClass === 'low' ? 'waterLowNeed' : 'waterGood', positive: true });
    else if (water < 0.55) reasons.push({ key: 'waterPoor', vars: { need: crop.waterNeedMm }, positive: false });
    reasons.push(...rot.reasons);
    if (st) {
      if (region === 1) reasons.push({ key: 'regionGood', vars: { state: `@states.${st.code}` }, positive: true });
      else reasons.push({ key: 'regionNew', vars: { state: `@states.${st.code}` }, positive: false });
    }
    if (input.duration !== 'any' && duration === 1) reasons.push({ key: 'durationMatch', vars: { days: `${crop.durationDays[0]}-${crop.durationDays[1]}` }, positive: true });

    const yf = 0.7 + 0.3 * ((climate + water + soil + ph.s) / 4);
    const f: FactorScores = {
      season: late ? 0.5 : 1, climate, water, soil, ph: ph.s, rotation: rot.s, region, budget: 0.8, duration, profit: 0.5, objective: 0.5,
    };
    return { id, f, reasons, yf, est: temp === null || input.soilType === 'unknown', late };
  });

  // Economics depend on suitability-adjusted yield
  const econ = new Map(drafts.map((d) => [
    d.id,
    computeEconomics(d.id, input, areaAcres || 1, d.yf, season, rain, priceOverrides[d.id]),
  ]));

  const rois = drafts.map((d) => econ.get(d.id)!.expected.roi);
  const minRoi = Math.min(...rois), maxRoi = Math.max(...rois);
  const costsPerAcre = drafts.map((d) => econ.get(d.id)!.totalCost / (areaAcres || 1));
  const minC = Math.min(...costsPerAcre), maxC = Math.max(...costsPerAcre);

  drafts.forEach((d, i) => {
    const e = econ.get(d.id)!;
    const crop = CROPS[d.id];
    d.f.profit = maxRoi > minRoi ? (rois[i] - minRoi) / (maxRoi - minRoi) : 0.5;
    if (budget > 0) {
      const ratio = e.totalCost / budget;
      d.f.budget = ratio <= 1 ? 1 : ratio <= 1.25 ? 0.6 : 0.25;
      if (ratio <= 1) d.reasons.push({ key: 'budgetFits', vars: { cost: Math.round(e.totalCost) }, positive: true });
      else d.reasons.push({ key: 'budgetOver', vars: { cost: Math.round(e.totalCost) }, positive: false });
    }
    const costNorm = maxC > minC ? (costsPerAcre[i] - minC) / (maxC - minC) : 0.5;
    switch (input.objective) {
      case 'profit': d.f.objective = d.f.profit; break;
      case 'yield': d.f.objective = clamp((d.f.climate + d.f.soil + d.f.water) / 3 + (crop.adv.includes('highYield') ? 0.1 : 0)); break;
      case 'lowInvestment': d.f.objective = 1 - costNorm; break;
      case 'waterSaving': d.f.objective = clamp((crop.waterClass === 'low' ? 1 : crop.waterClass === 'moderate' ? 0.55 : 0.1) + (crop.bestIrrigation.includes('drip') ? 0.1 : 0)); break;
      case 'sustainable': d.f.objective = crop.legume ? 1 : crop.family === 'millet' ? 0.9 : crop.organicFit * 0.8; break;
    }
    if (d.f.profit >= 0.7 && e.expected.roi > 0) d.reasons.push({ key: 'profitHigh', vars: { roi: Math.round(e.expected.roi) }, positive: true });
    if (e.expected.profit < 0) d.reasons.push({ key: 'lossRisk', positive: false });
  });

  const weights = { ...BASE_WEIGHTS };
  if (input.objective !== 'profit') weights.objective = 0.22;
  else weights.objective = 0.2;
  const wSum = Object.values(weights).reduce((a, b) => a + b, 0);

  const recs: CropRecommendation[] = drafts.map((d) => {
    const crop = CROPS[d.id];
    let score = (Object.keys(weights) as (keyof typeof weights)[]).reduce((a, k) => a + weights[k] * d.f[k], 0) / wSum;
    if (input.farmingType === 'organic') score *= 0.75 + 0.25 * crop.organicFit;
    else if (input.farmingType === 'integrated') score *= 0.9 + 0.1 * crop.organicFit;
    if (d.late) score *= 0.8;
    return {
      cropId: d.id,
      score: Math.round(clamp(score) * 100),
      factors: d.f,
      reasons: d.reasons,
      season,
      sowStart: nextSowDate(crop, season),
      economics: econ.get(d.id)!,
      estimated: d.est,
    };
  });
  recs.sort((a, b) => b.score - a.score || b.economics.expected.roi - a.economics.expected.roi);

  return {
    id: uid(),
    createdAt: new Date().toISOString(),
    input: { ...input },
    areaAcres,
    season,
    seasonAuto,
    place: ctx.place,
    climate: ctx.climate,
    weatherSummary: ctx.weatherSummary,
    recommendations: recs.slice(0, 5),
    missingData: missing,
    priceOverrides,
  };
}

/** Re-run economics for an existing plan after the farmer edits a selling price. */
export function repricePlan(plan: CropPlan, cropId: CropId, price: number | undefined): CropPlan {
  const overrides = { ...plan.priceOverrides };
  if (price && price > 0) overrides[cropId] = price;
  else delete overrides[cropId];
  const { rain } = seasonStats(plan.climate, plan.season);
  return {
    ...plan,
    priceOverrides: overrides,
    recommendations: plan.recommendations.map((r) => {
      if (r.cropId !== cropId) return r;
      const yf = 0.7 + 0.3 * ((r.factors.climate + r.factors.water + r.factors.soil + r.factors.ph) / 4);
      return { ...r, economics: computeEconomics(r.cropId, plan.input, plan.areaAcres || 1, yf, plan.season, rain, overrides[cropId]) };
    }),
  };
}

export { seasonStats };
