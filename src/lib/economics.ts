import type {
  AdvisorInput, CostBreakdown, CropId, Economics, FertilizerPlan, IrrigationMethod, Scenario, Season,
} from '../types';
import { CROPS, type CropData } from '../data/crops';
import { FERT_PRICE, IRRIGATION_SETUP, referencePrice } from '../data/prices';

const LEVEL_MULT = { low: 1.25, medium: 1, high: 0.75, unknown: 1 } as const;
const r05 = (n: number) => Math.round(n * 2) / 2;

export function fertilizerPlan(crop: CropData, input: AdvisorInput): FertilizerPlan {
  const prevLegume = input.prevCrop !== 'none' && input.prevCrop !== 'other' && input.prevCrop !== 'unknown' && CROPS[input.prevCrop]?.legume;
  let N = crop.npk[0] * LEVEL_MULT[input.nitrogen] * (prevLegume && !crop.legume ? 0.85 : 1);
  let P = crop.npk[1] * LEVEL_MULT[input.phosphorus];
  let K = crop.npk[2] * LEVEL_MULT[input.potassium];
  const notes: string[] = [];
  let fym = crop.fymT;
  let vermi = 0;
  let chemMult = 1;
  if (input.farmingType === 'organic') {
    chemMult = 0;
    fym = r05(crop.fymT * 1.5);
    vermi = 1;
    notes.push('organic');
  } else if (input.farmingType === 'integrated') {
    chemMult = 0.75;
    vermi = 0.5;
    notes.push('integrated');
  }
  if (prevLegume && !crop.legume) notes.push('prevLegume');
  if (crop.legume) notes.push('rhizobium');
  else if (crop.family === 'cereal' || crop.family === 'millet') notes.push('azospirillum');
  const unknownTest = input.nitrogen === 'unknown' && input.phosphorus === 'unknown' && input.potassium === 'unknown';
  if (unknownTest) notes.push('getSoilTest');
  const ph = parseFloat(input.ph);
  if (isFinite(ph) && ph < 5.5) notes.push('acidic');
  if (isFinite(ph) && ph > 8.5) notes.push('alkaline');
  if (crop.family === 'oilseed' || crop.id === 'onion') notes.push('sulphur');
  if (crop.id === 'rice' || crop.id === 'maize' || crop.id === 'wheat') notes.push('zinc');
  if (crop.gypsumKg) notes.push('gypsum');
  notes.push('noExcess');

  N *= chemMult; P *= chemMult; K *= chemMult;
  const dap = P / 0.46;
  const nFromDap = dap * 0.18;
  const mop = K / 0.6;
  // N supplied by DAP comes off the basal urea first; anything left over comes off the next top-dresses.
  let dapN = nFromDap;
  const splits = crop.nSplits.map((s) => {
    let n = N * s.frac;
    const used = Math.min(n, dapN);
    n -= used;
    dapN -= used;
    const stage = s.stage === 'basal' ? 'sowing' : s.stage;
    const das = s.stage === 'basal' ? 0 : crop.stages.find((x) => x.key === s.stage)?.das ?? 0;
    return { stage: stage as FertilizerPlan['splits'][number]['stage'], das, frac: s.frac, ureaKg: r05(n / 0.46) };
  });
  const urea = splits.reduce((a, s) => a + s.ureaKg, 0);
  return {
    organic: input.farmingType === 'organic',
    nPerAcre: r05(N), pPerAcre: r05(P), kPerAcre: r05(K),
    ureaPerAcre: r05(urea), dapPerAcre: r05(dap), mopPerAcre: r05(mop),
    fymPerAcre: fym, vermicompostPerAcre: vermi,
    gypsumPerAcre: crop.gypsumKg ? crop.gypsumKg : 0,
    notes, splits,
  };
}

export function chooseIrrigation(crop: CropData, input: AdvisorInput, season: Season, seasonRain: number | null): IrrigationMethod {
  const rainOk = seasonRain !== null && seasonRain * 0.6 >= crop.waterNeedMm * 0.8;
  if (season === 'kharif' && crop.rainfedOk && (input.system === 'rainfed' || rainOk)) return 'rainfed';
  if (input.system === 'drip' && crop.bestIrrigation.includes('drip')) return 'drip';
  if (input.system === 'sprinkler' && crop.bestIrrigation.includes('sprinkler')) return 'sprinkler';
  if (input.system === 'flood' && (crop.bestIrrigation.includes('flood') || crop.bestIrrigation.includes('furrow'))) {
    return crop.bestIrrigation.includes('flood') ? 'flood' : 'furrow';
  }
  if (input.water !== 'high' && crop.bestIrrigation.includes('drip')) return 'drip';
  if (input.water !== 'high' && crop.bestIrrigation.includes('sprinkler')) return 'sprinkler';
  return crop.bestIrrigation[0];
}

const ENERGY_PER_IRR: Record<AdvisorInput['source'], number> = {
  borewell: 300, openwell: 200, canal: 0, river: 200, rainwater: 50, other: 150,
};

export function irrigationCount(crop: CropData, method: IrrigationMethod, seasonRain: number | null): number {
  if (method === 'rainfed') return 1;
  const effRain = seasonRain === null ? crop.waterNeedMm * 0.2 : seasonRain * 0.6;
  const share = Math.max(0.3, 1 - effRain / crop.waterNeedMm);
  return Math.max(1, Math.round(crop.irrigations * share));
}

export function computeEconomics(
  cropId: CropId,
  input: AdvisorInput,
  areaAcres: number,
  yieldFactor: number,
  season: Season,
  seasonRain: number | null,
  priceOverride?: number,
): Economics {
  const crop = CROPS[cropId];
  const A = areaAcres;
  const fert = fertilizerPlan(crop, input);
  const method = chooseIrrigation(crop, input, season, seasonRain);
  const nIrr = irrigationCount(crop, method, seasonRain);
  const efficiency = method === 'drip' ? 0.5 : method === 'sprinkler' ? 0.7 : 1;
  const labourPerIrr = method === 'drip' || method === 'sprinkler' ? 60 : 150;
  const canalFee = input.source === 'canal' ? 400 : 0;
  const fc = crop.fixedCost;

  const costs: CostBreakdown = {
    landPrep: fc.landPrep * A,
    seed: crop.seedRate * crop.seedPrice * A,
    seedTreatment: fc.seedTreatment * A,
    fertilizer: (fert.ureaPerAcre * FERT_PRICE.urea + fert.dapPerAcre * FERT_PRICE.dap + fert.mopPerAcre * FERT_PRICE.mop + fert.gypsumPerAcre * FERT_PRICE.gypsum) * A,
    organicManure: (fert.fymPerAcre * FERT_PRICE.fymPerTonne + fert.vermicompostPerAcre * FERT_PRICE.vermicompostPerTonne) * A,
    plantProtection: fc.plantProtection * (input.farmingType === 'organic' ? 0.8 : 1) * A,
    irrigation: (method === 'rainfed' ? 0 : nIrr * labourPerIrr + canalFee) * A,
    energy: (method === 'rainfed' ? 0 : nIrr * ENERGY_PER_IRR[input.source] * efficiency) * A,
    labour: fc.labour * A,
    machinery: fc.machinery * A,
    harvesting: fc.harvesting * A,
    transport: fc.transport * A,
    misc: fc.misc * A,
  };
  (Object.keys(costs) as (keyof CostBreakdown)[]).forEach((k) => (costs[k] = Math.round(costs[k])));
  const totalCost = Object.values(costs).reduce((a, b) => a + b, 0);

  const orgMult = input.farmingType === 'organic' ? 0.85 : input.farmingType === 'integrated' ? 0.95 : 1;
  const yf = yieldFactor * orgMult;
  const yLow = crop.yieldQ[0] * yf;
  const yExp = crop.yieldQ[1] * yf;
  const yHigh = crop.yieldQ[2] * Math.min(1, yf + 0.1);
  const price = referencePrice(cropId, priceOverride);

  const sc = (yPerAcre: number, p: number, cost: number): Scenario => {
    const yieldQ = Math.round(yPerAcre * A * 10) / 10;
    const revenue = Math.round(yieldQ * p);
    const profit = revenue - Math.round(cost);
    return { yieldQ, price: p, cost: Math.round(cost), revenue, profit, roi: cost > 0 ? Math.round((profit / cost) * 1000) / 10 : 0 };
  };

  const expected = sc(yExp, price.modal, totalCost);
  return {
    areaAcres: A,
    costs,
    totalCost,
    expectedYieldQ: expected.yieldQ,
    yieldPerAcre: Math.round(yExp * 10) / 10,
    price,
    conservative: sc(yLow, price.low, totalCost * 1.1),
    expected,
    optimistic: sc(yHigh, price.high, totalCost),
    breakEvenPrice: expected.yieldQ > 0 ? Math.round(totalCost / expected.yieldQ) : 0,
    irrigationSetupCost: input.system === method ? 0 : Math.round(IRRIGATION_SETUP[method] * A),
    irrigationMethod: method,
    fertilizer: fert,
  };
}
