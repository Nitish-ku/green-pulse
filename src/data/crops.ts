import type {
  AdvKey, CropFamily, CropId, DisadvKey, DurationClass, IrrigationMethod, Season, SoilType, SowMethod, StageKey,
} from '../types';

/**
 * Crop knowledge base.
 * Values are compiled from typical ICAR / State Agricultural University package-of-practice ranges
 * for Indian conditions. Everything per acre. Costs are 2025-26 indicative INR figures and are
 * always shown to the farmer as estimates.
 */
export interface CropData {
  id: CropId;
  scientific: string;
  wiki: string; // Wikipedia title used to fetch a real photograph
  family: CropFamily;
  legume: boolean;
  seasons: Season[];
  sowWindow: Partial<Record<Season, [number, number]>>; // months 1-12, may wrap (12 -> 1)
  durationDays: [number, number];
  durationClass: DurationClass;
  tempOpt: [number, number];
  tempLimit: [number, number];
  waterNeedMm: number;
  waterClass: 'low' | 'moderate' | 'high';
  rainfedOk: boolean;
  soils: Record<Exclude<SoilType, 'unknown'>, number>;
  ph: [number, number];
  states: string[];
  yieldQ: [number, number, number]; // quintals per acre: low / expected / high
  npk: [number, number, number]; // kg nutrient per acre
  fymT: number; // tonnes FYM per acre
  gypsumKg?: number;
  seedRate: number; // kg per acre
  seedPrice: number; // Rs per kg
  sowMethod: SowMethod;
  nursery: boolean;
  rowCm: number;
  plantCm: number;
  depthCm: number;
  stages: { key: StageKey; das: number }[];
  nSplits: { stage: StageKey | 'basal'; frac: number }[];
  criticalStages: StageKey[];
  irrigations: number;
  intervalDays: [number, number];
  bestIrrigation: IrrigationMethod[];
  ploughings: number;
  fixedCost: {
    landPrep: number; seedTreatment: number; plantProtection: number; labour: number;
    machinery: number; harvesting: number; transport: number; misc: number;
  };
  varieties: string[];
  pests: string[]; // disease / pest ids
  organicFit: number;
  adv: AdvKey[];
  disadv: DisadvKey[];
  susceptibleTo: ('wilt' | 'nematode' | 'virus')[];
}

const soil = (
  black: number, red: number, alluvial: number, sandy: number, clay: number, loamy: number, laterite: number,
) => ({ black, red, alluvial, sandy, clay, loamy, laterite });

export const CROPS: Record<CropId, CropData> = {
  rice: {
    id: 'rice', scientific: 'Oryza sativa', wiki: 'Rice', family: 'cereal', legume: false,
    seasons: ['kharif', 'rabi'], sowWindow: { kharif: [6, 7], rabi: [11, 12] },
    durationDays: [110, 140], durationClass: 'medium', tempOpt: [22, 32], tempLimit: [16, 38],
    waterNeedMm: 1150, waterClass: 'high', rainfedOk: true,
    soils: soil(0.75, 0.6, 0.95, 0.25, 1, 0.8, 0.6), ph: [5.5, 7.5],
    states: ['WB', 'UP', 'PB', 'AP', 'TS', 'OD', 'CG', 'TN', 'BR', 'AS', 'KA', 'HR', 'JH', 'KL'],
    yieldQ: [16, 22, 28], npk: [48, 24, 16], fymT: 4, seedRate: 12, seedPrice: 50,
    sowMethod: 'transplant', nursery: true, rowCm: 20, plantCm: 15, depthCm: 2,
    stages: [
      { key: 'transplant', das: 0 }, { key: 'tillering', das: 20 }, { key: 'panicleInit', das: 45 },
      { key: 'flowering', das: 75 }, { key: 'grainFill', das: 90 }, { key: 'maturity', das: 120 },
    ],
    nSplits: [{ stage: 'basal', frac: 0.5 }, { stage: 'tillering', frac: 0.25 }, { stage: 'panicleInit', frac: 0.25 }],
    criticalStages: ['tillering', 'panicleInit', 'flowering'], irrigations: 20, intervalDays: [3, 5],
    bestIrrigation: ['flood'], ploughings: 2,
    fixedCost: { landPrep: 4500, seedTreatment: 150, plantProtection: 2500, labour: 9000, machinery: 2000, harvesting: 3500, transport: 1500, misc: 1000 },
    varieties: ['MTU 1010', 'BPT 5204 (Samba Mahsuri)', 'Swarna (MTU 7029)', 'IR 64', 'Pusa Basmati 1509'],
    pests: ['blast', 'bacterialBlight', 'brownSpot', 'sheathBlight', 'stemBorer', 'planthopper'],
    organicFit: 0.7, adv: ['msp', 'staple', 'fodder'], disadv: ['highWater', 'highLabour', 'pestPressure'],
    susceptibleTo: ['nematode'],
  },
  wheat: {
    id: 'wheat', scientific: 'Triticum aestivum', wiki: 'Wheat', family: 'cereal', legume: false,
    seasons: ['rabi'], sowWindow: { rabi: [11, 12] },
    durationDays: [110, 130], durationClass: 'medium', tempOpt: [15, 24], tempLimit: [8, 30],
    waterNeedMm: 450, waterClass: 'moderate', rainfedOk: false,
    soils: soil(0.85, 0.6, 1, 0.45, 0.7, 1, 0.4), ph: [6, 7.5],
    states: ['UP', 'PB', 'HR', 'MP', 'RJ', 'BR', 'GJ', 'UK', 'HP', 'MH'],
    yieldQ: [14, 19, 24], npk: [48, 24, 16], fymT: 4, seedRate: 40, seedPrice: 45,
    sowMethod: 'drill', nursery: false, rowCm: 22, plantCm: 5, depthCm: 5,
    stages: [
      { key: 'sowing', das: 0 }, { key: 'cri', das: 21 }, { key: 'tillering', das: 40 }, { key: 'jointing', das: 60 },
      { key: 'flowering', das: 80 }, { key: 'milk', das: 95 }, { key: 'maturity', das: 120 },
    ],
    nSplits: [{ stage: 'basal', frac: 0.5 }, { stage: 'cri', frac: 0.25 }, { stage: 'tillering', frac: 0.25 }],
    criticalStages: ['cri', 'jointing', 'flowering', 'milk'], irrigations: 5, intervalDays: [20, 25],
    bestIrrigation: ['sprinkler', 'flood'], ploughings: 2,
    fixedCost: { landPrep: 3500, seedTreatment: 150, plantProtection: 1200, labour: 5000, machinery: 1500, harvesting: 3000, transport: 1200, misc: 800 },
    varieties: ['HD 3086', 'DBW 187', 'HD 2967', 'GW 496', 'HI 1544 (Purna)'],
    pests: ['rust', 'powderyMildew', 'aphids'],
    organicFit: 0.7, adv: ['msp', 'staple', 'storable', 'fodder'], disadv: ['irrigationNeeded', 'heatSensitive'],
    susceptibleTo: [],
  },
  maize: {
    id: 'maize', scientific: 'Zea mays', wiki: 'Maize', family: 'cereal', legume: false,
    seasons: ['kharif', 'rabi', 'zaid'], sowWindow: { kharif: [6, 7], rabi: [10, 11], zaid: [2, 3] },
    durationDays: [95, 115], durationClass: 'medium', tempOpt: [20, 30], tempLimit: [12, 36],
    waterNeedMm: 550, waterClass: 'moderate', rainfedOk: true,
    soils: soil(0.8, 0.85, 0.95, 0.55, 0.5, 1, 0.6), ph: [5.8, 7.5],
    states: ['KA', 'MP', 'MH', 'TS', 'AP', 'BR', 'RJ', 'UP', 'TN', 'GJ'],
    yieldQ: [18, 25, 32], npk: [60, 24, 16], fymT: 4, seedRate: 8, seedPrice: 350,
    sowMethod: 'dibble', nursery: false, rowCm: 60, plantCm: 20, depthCm: 5,
    stages: [
      { key: 'sowing', das: 0 }, { key: 'knee', das: 30 }, { key: 'tasseling', das: 55 }, { key: 'silking', das: 60 },
      { key: 'grainFill', das: 75 }, { key: 'maturity', das: 105 },
    ],
    nSplits: [{ stage: 'basal', frac: 0.3 }, { stage: 'knee', frac: 0.4 }, { stage: 'tasseling', frac: 0.3 }],
    criticalStages: ['knee', 'tasseling', 'silking', 'grainFill'], irrigations: 7, intervalDays: [10, 14],
    bestIrrigation: ['furrow', 'drip'], ploughings: 2,
    fixedCost: { landPrep: 3500, seedTreatment: 200, plantProtection: 2000, labour: 6000, machinery: 1500, harvesting: 3000, transport: 1500, misc: 800 },
    varieties: ['DHM 117', 'Pusa HQPM 5', 'Nithyashree (NAH 2049)', 'Hema (NAH 1137)'],
    pests: ['fallArmyworm', 'leafBlight', 'stemBorer'],
    organicFit: 0.6, adv: ['industryDemand', 'fodder', 'highYield', 'msp'], disadv: ['pestPressure', 'priceVolatile'],
    susceptibleTo: [],
  },
  ragi: {
    id: 'ragi', scientific: 'Eleusine coracana', wiki: 'Eleusine coracana', family: 'millet', legume: false,
    seasons: ['kharif'], sowWindow: { kharif: [7, 8] },
    durationDays: [100, 120], durationClass: 'medium', tempOpt: [20, 30], tempLimit: [15, 36],
    waterNeedMm: 350, waterClass: 'low', rainfedOk: true,
    soils: soil(0.6, 1, 0.7, 0.65, 0.45, 0.85, 0.85), ph: [5, 8.2],
    states: ['KA', 'TN', 'AP', 'UK', 'MH', 'OD'],
    yieldQ: [8, 12, 16], npk: [30, 16, 12], fymT: 3, seedRate: 4, seedPrice: 60,
    sowMethod: 'drill', nursery: false, rowCm: 30, plantCm: 10, depthCm: 3,
    stages: [
      { key: 'sowing', das: 0 }, { key: 'tillering', das: 25 }, { key: 'flowering', das: 60 },
      { key: 'grainFill', das: 80 }, { key: 'maturity', das: 110 },
    ],
    nSplits: [{ stage: 'basal', frac: 0.5 }, { stage: 'tillering', frac: 0.5 }],
    criticalStages: ['tillering', 'flowering'], irrigations: 5, intervalDays: [10, 14],
    bestIrrigation: ['furrow', 'sprinkler'], ploughings: 2,
    fixedCost: { landPrep: 3000, seedTreatment: 100, plantProtection: 600, labour: 5000, machinery: 1000, harvesting: 2500, transport: 800, misc: 600 },
    varieties: ['GPU 28', 'ML 365', 'GPU 67', 'KMR 301'],
    pests: ['blast', 'stemBorer'],
    organicFit: 0.95, adv: ['droughtTolerant', 'lowInput', 'nutritious', 'storable', 'msp'], disadv: ['lowerYield'],
    susceptibleTo: [],
  },
  jowar: {
    id: 'jowar', scientific: 'Sorghum bicolor', wiki: 'Sorghum bicolor', family: 'millet', legume: false,
    seasons: ['kharif', 'rabi'], sowWindow: { kharif: [6, 7], rabi: [9, 10] },
    durationDays: [100, 120], durationClass: 'medium', tempOpt: [22, 32], tempLimit: [15, 40],
    waterNeedMm: 400, waterClass: 'low', rainfedOk: true,
    soils: soil(1, 0.75, 0.8, 0.5, 0.7, 0.85, 0.5), ph: [6, 8.5],
    states: ['MH', 'KA', 'TS', 'MP', 'RJ', 'AP', 'TN'],
    yieldQ: [7, 11, 15], npk: [32, 16, 16], fymT: 3, seedRate: 4, seedPrice: 120,
    sowMethod: 'drill', nursery: false, rowCm: 45, plantCm: 15, depthCm: 4,
    stages: [
      { key: 'sowing', das: 0 }, { key: 'vegetative', das: 30 }, { key: 'booting', das: 55 },
      { key: 'flowering', das: 70 }, { key: 'grainFill', das: 85 }, { key: 'maturity', das: 110 },
    ],
    nSplits: [{ stage: 'basal', frac: 0.5 }, { stage: 'vegetative', frac: 0.5 }],
    criticalStages: ['booting', 'flowering', 'grainFill'], irrigations: 4, intervalDays: [15, 20],
    bestIrrigation: ['furrow'], ploughings: 2,
    fixedCost: { landPrep: 3000, seedTreatment: 100, plantProtection: 800, labour: 4500, machinery: 1000, harvesting: 2500, transport: 800, misc: 600 },
    varieties: ['CSH 16', 'CSV 15', 'M 35-1 (Maldandi)', 'CSV 29R'],
    pests: ['shootFly', 'stemBorer', 'leafBlight'],
    organicFit: 0.9, adv: ['droughtTolerant', 'fodder', 'msp', 'lowInput'], disadv: ['birdDamage', 'lowerYield'],
    susceptibleTo: [],
  },
  bajra: {
    id: 'bajra', scientific: 'Pennisetum glaucum', wiki: 'Pearl millet', family: 'millet', legume: false,
    seasons: ['kharif', 'zaid'], sowWindow: { kharif: [6, 7], zaid: [2, 3] },
    durationDays: [75, 90], durationClass: 'short', tempOpt: [25, 33], tempLimit: [18, 42],
    waterNeedMm: 350, waterClass: 'low', rainfedOk: true,
    soils: soil(0.6, 0.8, 0.75, 1, 0.35, 0.85, 0.6), ph: [6.5, 8.5],
    states: ['RJ', 'UP', 'GJ', 'HR', 'MH', 'MP', 'KA'],
    yieldQ: [6, 9, 13], npk: [24, 12, 8], fymT: 2, seedRate: 1.6, seedPrice: 400,
    sowMethod: 'drill', nursery: false, rowCm: 45, plantCm: 15, depthCm: 3,
    stages: [
      { key: 'sowing', das: 0 }, { key: 'tillering', das: 25 }, { key: 'flowering', das: 50 },
      { key: 'grainFill', das: 60 }, { key: 'maturity', das: 85 },
    ],
    nSplits: [{ stage: 'basal', frac: 0.5 }, { stage: 'tillering', frac: 0.5 }],
    criticalStages: ['tillering', 'flowering'], irrigations: 3, intervalDays: [12, 15],
    bestIrrigation: ['sprinkler', 'furrow'], ploughings: 1,
    fixedCost: { landPrep: 2800, seedTreatment: 100, plantProtection: 600, labour: 4000, machinery: 1000, harvesting: 2200, transport: 700, misc: 500 },
    varieties: ['HHB 67 Improved', 'ICTP 8203', 'Dhanshakti', 'RHB 177'],
    pests: ['downyMildew', 'shootFly'],
    organicFit: 0.9, adv: ['droughtTolerant', 'shortDuration', 'lowInput', 'msp'], disadv: ['lowerYield', 'priceVolatile'],
    susceptibleTo: [],
  },
  tur: {
    id: 'tur', scientific: 'Cajanus cajan', wiki: 'Pigeon pea', family: 'pulse', legume: true,
    seasons: ['kharif'], sowWindow: { kharif: [6, 7] },
    durationDays: [150, 200], durationClass: 'long', tempOpt: [22, 32], tempLimit: [15, 38],
    waterNeedMm: 400, waterClass: 'low', rainfedOk: true,
    soils: soil(0.95, 0.85, 0.85, 0.5, 0.55, 0.9, 0.6), ph: [6.5, 7.5],
    states: ['MH', 'KA', 'TS', 'MP', 'UP', 'GJ', 'AP'],
    yieldQ: [3, 5, 7], npk: [10, 20, 8], fymT: 2, seedRate: 6, seedPrice: 120,
    sowMethod: 'dibble', nursery: false, rowCm: 90, plantCm: 30, depthCm: 5,
    stages: [
      { key: 'sowing', das: 0 }, { key: 'branching', das: 45 }, { key: 'flowering', das: 100 },
      { key: 'podding', das: 120 }, { key: 'maturity', das: 170 },
    ],
    nSplits: [{ stage: 'basal', frac: 1 }],
    criticalStages: ['flowering', 'podding'], irrigations: 3, intervalDays: [20, 30],
    bestIrrigation: ['drip', 'furrow'], ploughings: 2,
    fixedCost: { landPrep: 3000, seedTreatment: 150, plantProtection: 2500, labour: 5000, machinery: 1000, harvesting: 2500, transport: 800, misc: 600 },
    varieties: ['BSMR 736', 'TS 3R', 'ICPL 87119 (Asha)', 'GRG 811', 'Pusa Arhar 16'],
    pests: ['fusariumWilt', 'podBorer', 'mosaicVirus'],
    organicFit: 0.9, adv: ['nFix', 'msp', 'highValue', 'droughtTolerant'], disadv: ['longDuration', 'pestPressure'],
    susceptibleTo: ['wilt'],
  },
  chickpea: {
    id: 'chickpea', scientific: 'Cicer arietinum', wiki: 'Chickpea', family: 'pulse', legume: true,
    seasons: ['rabi'], sowWindow: { rabi: [10, 11] },
    durationDays: [95, 120], durationClass: 'medium', tempOpt: [15, 25], tempLimit: [8, 32],
    waterNeedMm: 280, waterClass: 'low', rainfedOk: true,
    soils: soil(1, 0.65, 0.85, 0.5, 0.7, 0.9, 0.4), ph: [6, 8],
    states: ['MP', 'MH', 'RJ', 'KA', 'UP', 'GJ', 'AP'],
    yieldQ: [4, 6, 8], npk: [8, 20, 8], fymT: 2, seedRate: 30, seedPrice: 90,
    sowMethod: 'drill', nursery: false, rowCm: 30, plantCm: 10, depthCm: 7,
    stages: [
      { key: 'sowing', das: 0 }, { key: 'branching', das: 30 }, { key: 'flowering', das: 50 },
      { key: 'podding', das: 70 }, { key: 'maturity', das: 105 },
    ],
    nSplits: [{ stage: 'basal', frac: 1 }],
    criticalStages: ['branching', 'podding'], irrigations: 2, intervalDays: [25, 35],
    bestIrrigation: ['sprinkler'], ploughings: 2,
    fixedCost: { landPrep: 3000, seedTreatment: 150, plantProtection: 1800, labour: 4000, machinery: 1000, harvesting: 2500, transport: 800, misc: 600 },
    varieties: ['JG 11', 'JAKI 9218', 'KAK 2', 'Pusa 372', 'GBM 2'],
    pests: ['fusariumWilt', 'podBorer'],
    organicFit: 0.9, adv: ['nFix', 'msp', 'lowInput', 'storable'], disadv: ['pestPressure', 'frostSensitive'],
    susceptibleTo: ['wilt'],
  },
  moong: {
    id: 'moong', scientific: 'Vigna radiata', wiki: 'Mung bean', family: 'pulse', legume: true,
    seasons: ['kharif', 'zaid'], sowWindow: { kharif: [6, 7], zaid: [3, 4] },
    durationDays: [60, 75], durationClass: 'short', tempOpt: [25, 35], tempLimit: [18, 40],
    waterNeedMm: 300, waterClass: 'low', rainfedOk: true,
    soils: soil(0.75, 0.8, 0.9, 0.65, 0.45, 1, 0.55), ph: [6.2, 7.5],
    states: ['RJ', 'MH', 'KA', 'MP', 'OD', 'AP', 'TS', 'BR'],
    yieldQ: [2.5, 3.5, 5], npk: [8, 16, 8], fymT: 2, seedRate: 8, seedPrice: 130,
    sowMethod: 'drill', nursery: false, rowCm: 30, plantCm: 10, depthCm: 4,
    stages: [
      { key: 'sowing', das: 0 }, { key: 'branching', das: 20 }, { key: 'flowering', das: 35 },
      { key: 'podding', das: 45 }, { key: 'maturity', das: 68 },
    ],
    nSplits: [{ stage: 'basal', frac: 1 }],
    criticalStages: ['flowering', 'podding'], irrigations: 4, intervalDays: [10, 15],
    bestIrrigation: ['sprinkler'], ploughings: 1,
    fixedCost: { landPrep: 2800, seedTreatment: 150, plantProtection: 1500, labour: 3500, machinery: 800, harvesting: 2200, transport: 600, misc: 500 },
    varieties: ['IPM 02-3', 'SML 668', 'BGS 9', 'Pusa Vishal'],
    pests: ['mosaicVirus', 'powderyMildew', 'whitefly'],
    organicFit: 0.9, adv: ['shortDuration', 'nFix', 'msp', 'highValue'], disadv: ['pestPressure', 'lowerYield'],
    susceptibleTo: ['virus'],
  },
  groundnut: {
    id: 'groundnut', scientific: 'Arachis hypogaea', wiki: 'Peanut', family: 'oilseed', legume: true,
    seasons: ['kharif', 'rabi'], sowWindow: { kharif: [6, 7], rabi: [12, 1] },
    durationDays: [100, 120], durationClass: 'medium', tempOpt: [22, 30], tempLimit: [15, 36],
    waterNeedMm: 500, waterClass: 'moderate', rainfedOk: true,
    soils: soil(0.55, 1, 0.75, 0.95, 0.3, 0.95, 0.7), ph: [6, 7.5],
    states: ['GJ', 'RJ', 'TN', 'AP', 'KA', 'MH'],
    yieldQ: [6, 9, 12], npk: [8, 16, 16], fymT: 3, gypsumKg: 200, seedRate: 50, seedPrice: 130,
    sowMethod: 'drill', nursery: false, rowCm: 30, plantCm: 10, depthCm: 5,
    stages: [
      { key: 'sowing', das: 0 }, { key: 'flowering', das: 30 }, { key: 'pegging', das: 40 },
      { key: 'podding', das: 60 }, { key: 'maturity', das: 110 },
    ],
    nSplits: [{ stage: 'basal', frac: 1 }],
    criticalStages: ['pegging', 'podding'], irrigations: 8, intervalDays: [10, 12],
    bestIrrigation: ['sprinkler'], ploughings: 2,
    fixedCost: { landPrep: 3500, seedTreatment: 200, plantProtection: 2000, labour: 8000, machinery: 1500, harvesting: 4000, transport: 1000, misc: 800 },
    varieties: ['TMV 2', 'GPBD 4', 'Dharani', 'Kadiri 6 (K 6)', 'Girnar 2'],
    pests: ['tikka', 'rust', 'collarRot'],
    organicFit: 0.75, adv: ['msp', 'highValue', 'industryDemand', 'fodder'], disadv: ['highLabour', 'pestPressure'],
    susceptibleTo: [],
  },
  soybean: {
    id: 'soybean', scientific: 'Glycine max', wiki: 'Soybean', family: 'oilseed', legume: true,
    seasons: ['kharif'], sowWindow: { kharif: [6, 7] },
    durationDays: [90, 110], durationClass: 'medium', tempOpt: [22, 30], tempLimit: [15, 35],
    waterNeedMm: 450, waterClass: 'moderate', rainfedOk: true,
    soils: soil(1, 0.7, 0.8, 0.4, 0.65, 0.9, 0.5), ph: [6, 7.5],
    states: ['MP', 'MH', 'RJ', 'KA', 'TS'],
    yieldQ: [5, 8, 10], npk: [12, 24, 12], fymT: 2, seedRate: 30, seedPrice: 90,
    sowMethod: 'drill', nursery: false, rowCm: 45, plantCm: 5, depthCm: 4,
    stages: [
      { key: 'sowing', das: 0 }, { key: 'branching', das: 25 }, { key: 'flowering', das: 40 },
      { key: 'podding', das: 55 }, { key: 'maturity', das: 100 },
    ],
    nSplits: [{ stage: 'basal', frac: 1 }],
    criticalStages: ['flowering', 'podding'], irrigations: 3, intervalDays: [15, 20],
    bestIrrigation: ['sprinkler', 'furrow'], ploughings: 2,
    fixedCost: { landPrep: 3000, seedTreatment: 200, plantProtection: 2000, labour: 4500, machinery: 1200, harvesting: 2800, transport: 900, misc: 600 },
    varieties: ['JS 335', 'JS 95-60', 'DSb 21', 'JS 20-34'],
    pests: ['rust', 'mosaicVirus', 'podBorer'],
    organicFit: 0.75, adv: ['nFix', 'msp', 'industryDemand'], disadv: ['priceVolatile', 'waterlogSensitive'],
    susceptibleTo: ['virus'],
  },
  mustard: {
    id: 'mustard', scientific: 'Brassica juncea', wiki: 'Brassica juncea', family: 'oilseed', legume: false,
    seasons: ['rabi'], sowWindow: { rabi: [10, 11] },
    durationDays: [110, 140], durationClass: 'medium', tempOpt: [15, 25], tempLimit: [8, 30],
    waterNeedMm: 280, waterClass: 'low', rainfedOk: false,
    soils: soil(0.7, 0.6, 1, 0.7, 0.55, 0.95, 0.4), ph: [6, 8],
    states: ['RJ', 'UP', 'HR', 'MP', 'WB', 'GJ', 'AS', 'PB'],
    yieldQ: [4, 6, 8], npk: [32, 16, 16], fymT: 3, seedRate: 2, seedPrice: 200,
    sowMethod: 'drill', nursery: false, rowCm: 45, plantCm: 15, depthCm: 2,
    stages: [
      { key: 'sowing', das: 0 }, { key: 'branching', das: 30 }, { key: 'flowering', das: 50 },
      { key: 'podding', das: 70 }, { key: 'maturity', das: 125 },
    ],
    nSplits: [{ stage: 'basal', frac: 0.5 }, { stage: 'branching', frac: 0.5 }],
    criticalStages: ['branching', 'podding'], irrigations: 3, intervalDays: [25, 30],
    bestIrrigation: ['sprinkler', 'furrow'], ploughings: 2,
    fixedCost: { landPrep: 3000, seedTreatment: 100, plantProtection: 1200, labour: 4000, machinery: 1000, harvesting: 2500, transport: 800, misc: 600 },
    varieties: ['Pusa Bold', 'RH 749', 'Giriraj (DRMRIJ 31)', 'Pusa Mustard 25'],
    pests: ['aphids', 'leafBlight', 'powderyMildew'],
    organicFit: 0.75, adv: ['msp', 'lowInput', 'industryDemand'], disadv: ['pestPressure', 'frostSensitive'],
    susceptibleTo: [],
  },
  cotton: {
    id: 'cotton', scientific: 'Gossypium hirsutum', wiki: 'Cotton', family: 'fibre', legume: false,
    seasons: ['kharif'], sowWindow: { kharif: [5, 7] },
    durationDays: [150, 180], durationClass: 'long', tempOpt: [22, 32], tempLimit: [16, 40],
    waterNeedMm: 800, waterClass: 'moderate', rainfedOk: true,
    soils: soil(1, 0.65, 0.8, 0.45, 0.6, 0.8, 0.4), ph: [6, 8.5],
    states: ['GJ', 'MH', 'TS', 'KA', 'HR', 'PB', 'RJ', 'MP', 'AP'],
    yieldQ: [6, 9, 12], npk: [50, 25, 25], fymT: 4, seedRate: 0.95, seedPrice: 1900,
    sowMethod: 'dibble', nursery: false, rowCm: 90, plantCm: 60, depthCm: 4,
    stages: [
      { key: 'sowing', das: 0 }, { key: 'squaring', das: 45 }, { key: 'flowering', das: 70 },
      { key: 'bollDev', das: 100 }, { key: 'maturity', das: 165 },
    ],
    nSplits: [{ stage: 'basal', frac: 0.2 }, { stage: 'squaring', frac: 0.4 }, { stage: 'flowering', frac: 0.4 }],
    criticalStages: ['squaring', 'flowering', 'bollDev'], irrigations: 10, intervalDays: [10, 15],
    bestIrrigation: ['drip', 'furrow'], ploughings: 2,
    fixedCost: { landPrep: 4000, seedTreatment: 200, plantProtection: 5000, labour: 12000, machinery: 1500, harvesting: 6000, transport: 1200, misc: 1000 },
    varieties: ['Bollgard II Bt hybrids', 'Suraj'],
    pests: ['pinkBollworm', 'whitefly', 'jassids', 'leafCurlVirus'],
    organicFit: 0.4, adv: ['highValue', 'msp', 'industryDemand'], disadv: ['highInvestment', 'pestPressure', 'longDuration', 'highLabour'],
    susceptibleTo: ['virus'],
  },
  sugarcane: {
    id: 'sugarcane', scientific: 'Saccharum officinarum', wiki: 'Sugarcane', family: 'cash', legume: false,
    seasons: ['kharif', 'rabi', 'zaid'], sowWindow: { kharif: [7, 8], rabi: [10, 11], zaid: [1, 3] },
    durationDays: [300, 365], durationClass: 'long', tempOpt: [22, 34], tempLimit: [15, 40],
    waterNeedMm: 1800, waterClass: 'high', rainfedOk: false,
    soils: soil(0.95, 0.7, 1, 0.4, 0.7, 0.95, 0.55), ph: [6.5, 7.5],
    states: ['UP', 'MH', 'KA', 'TN', 'BR', 'GJ', 'HR', 'PB', 'AP'],
    yieldQ: [280, 380, 480], npk: [100, 40, 48], fymT: 10, seedRate: 3500, seedPrice: 4,
    sowMethod: 'setts', nursery: false, rowCm: 120, plantCm: 45, depthCm: 5,
    stages: [
      { key: 'sowing', das: 0 }, { key: 'establishment', das: 30 }, { key: 'formative', das: 60 },
      { key: 'earthingUp', das: 90 }, { key: 'grandGrowth', das: 150 }, { key: 'maturity', das: 330 },
    ],
    nSplits: [{ stage: 'establishment', frac: 0.33 }, { stage: 'formative', frac: 0.33 }, { stage: 'earthingUp', frac: 0.34 }],
    criticalStages: ['formative', 'grandGrowth'], irrigations: 30, intervalDays: [7, 12],
    bestIrrigation: ['drip', 'furrow'], ploughings: 3,
    fixedCost: { landPrep: 7000, seedTreatment: 500, plantProtection: 3000, labour: 20000, machinery: 3000, harvesting: 15000, transport: 6000, misc: 2000 },
    varieties: ['Co 86032', 'CoM 0265', 'Co 0238', 'Co 62175'],
    pests: ['redRot', 'stemBorer'],
    organicFit: 0.55, adv: ['assuredBuyer', 'industryDemand', 'highYield'], disadv: ['highWater', 'longDuration', 'highInvestment'],
    susceptibleTo: [],
  },
  tomato: {
    id: 'tomato', scientific: 'Solanum lycopersicum', wiki: 'Tomato', family: 'vegetable', legume: false,
    seasons: ['kharif', 'rabi', 'zaid'], sowWindow: { kharif: [6, 7], rabi: [10, 11], zaid: [1, 2] },
    durationDays: [110, 140], durationClass: 'medium', tempOpt: [18, 28], tempLimit: [12, 34],
    waterNeedMm: 600, waterClass: 'moderate', rainfedOk: false,
    soils: soil(0.7, 0.9, 0.85, 0.65, 0.45, 1, 0.6), ph: [6, 7],
    states: ['AP', 'KA', 'MP', 'OD', 'GJ', 'WB', 'MH', 'TN', 'CG'],
    yieldQ: [80, 120, 180], npk: [75, 40, 40], fymT: 10, seedRate: 0.06, seedPrice: 40000,
    sowMethod: 'transplant', nursery: true, rowCm: 60, plantCm: 45, depthCm: 1,
    stages: [
      { key: 'transplant', das: 0 }, { key: 'vegetative', das: 20 }, { key: 'flowering', das: 40 },
      { key: 'fruiting', das: 60 }, { key: 'maturity', das: 120 },
    ],
    nSplits: [{ stage: 'basal', frac: 0.4 }, { stage: 'vegetative', frac: 0.2 }, { stage: 'flowering', frac: 0.2 }, { stage: 'fruiting', frac: 0.2 }],
    criticalStages: ['flowering', 'fruiting'], irrigations: 20, intervalDays: [5, 7],
    bestIrrigation: ['drip'], ploughings: 3,
    fixedCost: { landPrep: 5000, seedTreatment: 300, plantProtection: 8000, labour: 20000, machinery: 2000, harvesting: 6000, transport: 5000, misc: 2000 },
    varieties: ['Arka Rakshak (F1)', 'Arka Samrat (F1)', 'Arka Vikas', 'Pusa Ruby'],
    pests: ['earlyBlight', 'lateBlight', 'leafCurlVirus', 'bacterialWilt', 'fruitBorer', 'whitefly'],
    organicFit: 0.5, adv: ['highValue', 'highYield', 'shortDuration'], disadv: ['perishable', 'priceVolatile', 'highInvestment', 'pestPressure'],
    susceptibleTo: ['wilt', 'nematode', 'virus'],
  },
  onion: {
    id: 'onion', scientific: 'Allium cepa', wiki: 'Onion', family: 'vegetable', legume: false,
    seasons: ['kharif', 'rabi'], sowWindow: { kharif: [6, 7], rabi: [11, 12] },
    durationDays: [110, 130], durationClass: 'medium', tempOpt: [15, 25], tempLimit: [10, 32],
    waterNeedMm: 500, waterClass: 'moderate', rainfedOk: false,
    soils: soil(0.75, 0.85, 0.9, 0.6, 0.45, 1, 0.55), ph: [6, 7.5],
    states: ['MH', 'MP', 'KA', 'GJ', 'RJ', 'BR', 'AP'],
    yieldQ: [60, 90, 120], npk: [40, 20, 20], fymT: 8, seedRate: 3.5, seedPrice: 1800,
    sowMethod: 'transplant', nursery: true, rowCm: 15, plantCm: 10, depthCm: 1,
    stages: [
      { key: 'transplant', das: 0 }, { key: 'vegetative', das: 30 }, { key: 'bulbing', das: 60 }, { key: 'maturity', das: 120 },
    ],
    nSplits: [{ stage: 'basal', frac: 0.5 }, { stage: 'vegetative', frac: 0.25 }, { stage: 'bulbing', frac: 0.25 }],
    criticalStages: ['bulbing'], irrigations: 15, intervalDays: [7, 10],
    bestIrrigation: ['drip', 'sprinkler'], ploughings: 2,
    fixedCost: { landPrep: 5000, seedTreatment: 200, plantProtection: 5000, labour: 18000, machinery: 1500, harvesting: 6000, transport: 4000, misc: 1500 },
    varieties: ['Arka Kalyan', 'Bhima Super', 'Bhima Shakti', 'Agrifound Dark Red', 'N-53'],
    pests: ['purpleBlotch', 'thrips'],
    organicFit: 0.6, adv: ['highValue', 'storable', 'export'], disadv: ['priceVolatile', 'highLabour'],
    susceptibleTo: [],
  },
  chilli: {
    id: 'chilli', scientific: 'Capsicum annuum', wiki: 'Chili pepper', family: 'vegetable', legume: false,
    seasons: ['kharif', 'rabi'], sowWindow: { kharif: [6, 8], rabi: [10, 11] },
    durationDays: [150, 180], durationClass: 'long', tempOpt: [20, 30], tempLimit: [15, 36],
    waterNeedMm: 650, waterClass: 'moderate', rainfedOk: false,
    soils: soil(0.95, 0.9, 0.85, 0.55, 0.5, 0.95, 0.6), ph: [6, 7.5],
    states: ['AP', 'TS', 'KA', 'MP', 'WB', 'OD', 'MH'],
    yieldQ: [6, 9, 12], npk: [48, 24, 24], fymT: 8, seedRate: 0.08, seedPrice: 50000,
    sowMethod: 'transplant', nursery: true, rowCm: 60, plantCm: 45, depthCm: 1,
    stages: [
      { key: 'transplant', das: 0 }, { key: 'branching', das: 30 }, { key: 'flowering', das: 60 },
      { key: 'fruiting', das: 80 }, { key: 'maturity', das: 165 },
    ],
    nSplits: [{ stage: 'basal', frac: 0.4 }, { stage: 'branching', frac: 0.2 }, { stage: 'flowering', frac: 0.2 }, { stage: 'fruiting', frac: 0.2 }],
    criticalStages: ['flowering', 'fruiting'], irrigations: 20, intervalDays: [6, 8],
    bestIrrigation: ['drip'], ploughings: 3,
    fixedCost: { landPrep: 5000, seedTreatment: 200, plantProtection: 9000, labour: 20000, machinery: 2000, harvesting: 10000, transport: 2000, misc: 1500 },
    varieties: ['Byadgi Dabbi', 'Arka Lohit', 'Pusa Jwala', 'LCA 334', 'Arka Meghana (F1)'],
    pests: ['thrips', 'mites', 'anthracnose', 'leafCurlVirus', 'powderyMildew'],
    organicFit: 0.55, adv: ['highValue', 'export', 'storable'], disadv: ['pestPressure', 'highInvestment', 'longDuration', 'highLabour'],
    susceptibleTo: ['virus', 'wilt'],
  },
  potato: {
    id: 'potato', scientific: 'Solanum tuberosum', wiki: 'Potato', family: 'vegetable', legume: false,
    seasons: ['rabi'], sowWindow: { rabi: [10, 11] },
    durationDays: [80, 110], durationClass: 'short', tempOpt: [15, 22], tempLimit: [8, 28],
    waterNeedMm: 480, waterClass: 'moderate', rainfedOk: false,
    soils: soil(0.5, 0.75, 0.95, 0.85, 0.35, 1, 0.55), ph: [5.2, 6.5],
    states: ['UP', 'WB', 'BR', 'GJ', 'MP', 'PB', 'AS', 'KA'],
    yieldQ: [70, 100, 130], npk: [60, 32, 40], fymT: 8, seedRate: 1000, seedPrice: 22,
    sowMethod: 'tubers', nursery: false, rowCm: 60, plantCm: 20, depthCm: 8,
    stages: [
      { key: 'sowing', das: 0 }, { key: 'earthingUp', das: 30 }, { key: 'stolon', das: 35 },
      { key: 'tuberBulking', das: 60 }, { key: 'maturity', das: 95 },
    ],
    nSplits: [{ stage: 'basal', frac: 0.5 }, { stage: 'earthingUp', frac: 0.5 }],
    criticalStages: ['stolon', 'tuberBulking'], irrigations: 8, intervalDays: [8, 12],
    bestIrrigation: ['sprinkler', 'furrow'], ploughings: 3,
    fixedCost: { landPrep: 6000, seedTreatment: 800, plantProtection: 6000, labour: 14000, machinery: 3000, harvesting: 6000, transport: 4000, misc: 1500 },
    varieties: ['Kufri Jyoti', 'Kufri Pukhraj', 'Kufri Chipsona-1', 'Kufri Bahar'],
    pests: ['lateBlight', 'earlyBlight', 'aphids'],
    organicFit: 0.5, adv: ['highYield', 'staple', 'storable'], disadv: ['highInvestment', 'priceVolatile'],
    susceptibleTo: ['nematode', 'virus'],
  },
};

export const CROP_IDS = Object.keys(CROPS) as CropId[];
