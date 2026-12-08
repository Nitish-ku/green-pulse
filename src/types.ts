export type Lang = 'en' | 'hi' | 'kn';
export const LANGS: Lang[] = ['en', 'hi', 'kn'];

export type SoilType = 'black' | 'red' | 'alluvial' | 'sandy' | 'clay' | 'loamy' | 'laterite' | 'unknown';
export type NutrientLevel = 'low' | 'medium' | 'high' | 'unknown';
export type MoistureLevel = 'dry' | 'moist' | 'wet' | 'unknown';
export type WaterAvail = 'low' | 'moderate' | 'high';
export type IrrigationSource = 'borewell' | 'openwell' | 'canal' | 'river' | 'rainwater' | 'other';
export type IrrigationSystem = 'drip' | 'sprinkler' | 'flood' | 'rainfed' | 'other';
export type DurationPref = 'short' | 'medium' | 'long' | 'any';
export type DurationClass = 'short' | 'medium' | 'long';
export type Objective = 'profit' | 'yield' | 'lowInvestment' | 'waterSaving' | 'sustainable';
export type FarmingType = 'organic' | 'conventional' | 'integrated';
export type Season = 'kharif' | 'rabi' | 'zaid';
export type SeasonPref = Season | 'auto';
export type AreaUnit = 'acre' | 'hectare' | 'bigha';
export type PrevProblem = 'fungal' | 'bacterial' | 'virus' | 'pests' | 'wilt' | 'nematode' | 'weeds';
export type IrrigationMethod = 'drip' | 'sprinkler' | 'furrow' | 'flood' | 'rainfed';

export type CropId =
  | 'rice' | 'wheat' | 'maize' | 'ragi' | 'jowar' | 'bajra' | 'tur' | 'chickpea' | 'moong'
  | 'groundnut' | 'soybean' | 'mustard' | 'cotton' | 'sugarcane' | 'tomato' | 'onion' | 'chilli' | 'potato';

export type CropFamily = 'cereal' | 'millet' | 'pulse' | 'oilseed' | 'fibre' | 'cash' | 'vegetable';

export type StageKey =
  | 'sowing' | 'transplant' | 'establishment' | 'tillering' | 'cri' | 'jointing' | 'panicleInit' | 'booting'
  | 'flowering' | 'grainFill' | 'milk' | 'knee' | 'tasseling' | 'silking' | 'branching' | 'podding'
  | 'pegging' | 'squaring' | 'bollDev' | 'formative' | 'grandGrowth' | 'vegetative' | 'fruiting'
  | 'bulbing' | 'stolon' | 'tuberBulking' | 'earthingUp' | 'maturity';

export type SowMethod = 'transplant' | 'drill' | 'dibble' | 'broadcast' | 'setts' | 'tubers';

export type AdvKey =
  | 'msp' | 'staple' | 'fodder' | 'storable' | 'industryDemand' | 'droughtTolerant' | 'lowInput'
  | 'nutritious' | 'shortDuration' | 'nFix' | 'highValue' | 'highYield' | 'export' | 'assuredBuyer';
export type DisadvKey =
  | 'highWater' | 'highLabour' | 'pestPressure' | 'irrigationNeeded' | 'heatSensitive' | 'priceVolatile'
  | 'lowerYield' | 'birdDamage' | 'longDuration' | 'waterlogSensitive' | 'frostSensitive'
  | 'highInvestment' | 'perishable';

export interface AdvisorInput {
  area: string;
  unit: AreaUnit;
  bighaToAcre: string;
  country: string;
  state: string;
  district: string;
  taluk: string;
  village: string;
  pin: string;
  soilType: SoilType;
  ph: string;
  nitrogen: NutrientLevel;
  phosphorus: NutrientLevel;
  potassium: NutrientLevel;
  moisture: MoistureLevel;
  soilReportName: string;
  prevCrop: CropId | 'none' | 'other' | 'unknown';
  prevCropOther: string;
  prevSeason: Season | 'unknown';
  prevYield: string;
  prevFertilizer: string;
  prevProblems: PrevProblem[];
  fallowMonths: string;
  water: WaterAvail;
  source: IrrigationSource;
  system: IrrigationSystem;
  budget: string;
  duration: DurationPref;
  objective: Objective;
  farmingType: FarmingType;
  season: SeasonPref;
}

export interface GeoPlace {
  name: string;
  admin1?: string;
  admin2?: string;
  lat: number;
  lon: number;
  matchedOn: 'village' | 'taluk' | 'district' | 'pin' | 'state';
}

export interface WeatherNow {
  temp: number;
  humidity: number;
  precipitation: number;
  wind: number;
  code: number;
}
export interface WeatherDay {
  date: string;
  tMax: number;
  tMin: number;
  rain: number;
  rainProb: number;
  wind: number;
  code: number;
}
export interface WeatherData {
  place: GeoPlace;
  now: WeatherNow;
  days: WeatherDay[];
  soilMoisture: number | null; // m3/m3 model estimate
  fetchedAt: string;
}
export interface ClimateData {
  year: number;
  monthlyTemp: number[]; // 12 values, deg C
  monthlyRain: number[]; // 12 values, mm
  annualRain: number;
  source: 'open-meteo-archive' | 'state-baseline';
}

export interface FactorScores {
  season: number;
  climate: number;
  water: number;
  soil: number;
  ph: number;
  rotation: number;
  region: number;
  budget: number;
  duration: number;
  profit: number;
  objective: number;
}

export interface ReasonItem {
  key: string; // i18n key under reasons.*
  vars?: Record<string, string | number>;
  positive: boolean;
}

export interface CostBreakdown {
  landPrep: number;
  seed: number;
  seedTreatment: number;
  fertilizer: number;
  organicManure: number;
  plantProtection: number;
  irrigation: number;
  energy: number;
  labour: number;
  machinery: number;
  harvesting: number;
  transport: number;
  misc: number;
}

export interface Scenario {
  yieldQ: number; // total production in quintals
  price: number; // Rs per quintal
  cost: number;
  revenue: number;
  profit: number;
  roi: number;
}

export interface PriceInfo {
  kind: 'msp' | 'frp' | 'indicative' | 'live' | 'user';
  modal: number;
  low: number;
  high: number;
  sourceKey: string; // i18n key under market.sources.*
  date: string; // as-of date (ISO or label)
  market?: string;
}

export interface Economics {
  areaAcres: number;
  costs: CostBreakdown;
  totalCost: number;
  expectedYieldQ: number;
  yieldPerAcre: number;
  price: PriceInfo;
  conservative: Scenario;
  expected: Scenario;
  optimistic: Scenario;
  breakEvenPrice: number;
  irrigationSetupCost: number;
  irrigationMethod: IrrigationMethod;
  fertilizer: FertilizerPlan;
}

export interface FertilizerPlan {
  organic: boolean;
  nPerAcre: number;
  pPerAcre: number;
  kPerAcre: number;
  ureaPerAcre: number;
  dapPerAcre: number;
  mopPerAcre: number;
  fymPerAcre: number; // tonnes
  vermicompostPerAcre: number; // tonnes
  gypsumPerAcre: number; // kg
  notes: string[]; // i18n keys under guide.fertNotes.*
  splits: { stage: StageKey; das: number; frac: number; ureaKg: number }[];
}

export interface CropRecommendation {
  cropId: CropId;
  score: number;
  factors: FactorScores;
  reasons: ReasonItem[];
  season: Season;
  sowStart: string; // ISO date
  economics: Economics;
  estimated: boolean; // true when key inputs were missing or climate fell back
}

export interface CropPlan {
  id: string;
  createdAt: string;
  input: AdvisorInput;
  areaAcres: number;
  season: Season;
  seasonAuto: boolean;
  place: GeoPlace | null;
  climate: ClimateData | null;
  weatherSummary: { rain7: number; tMax: number; tMin: number; humidity: number } | null;
  recommendations: CropRecommendation[];
  missingData: string[]; // i18n keys under advisor.missing.*
  priceOverrides: Partial<Record<CropId, number>>;
}

export type SymptomId =
  | 'yellowLeaves' | 'yellowOld' | 'interveinal' | 'brownSpots' | 'ringSpots' | 'spindleSpots'
  | 'waterSoaked' | 'whitePowder' | 'downyGrowth' | 'rustPustules' | 'wilting' | 'wiltGreen'
  | 'curling' | 'mosaic' | 'stunted' | 'holes' | 'insectsSeen' | 'larvaeSeen' | 'fruitRot'
  | 'stemRot' | 'rootRot' | 'dryTips' | 'purpleLeaves' | 'deadHeart' | 'boreHoles' | 'sticky'
  | 'silvery' | 'redStem';

export type DiseaseType = 'fungal' | 'bacterial' | 'viral' | 'pest' | 'nutrient' | 'abiotic';

export interface ImageSignals {
  width: number;
  height: number;
  brightness: number; // 0-255
  sharpness: number; // laplacian variance
  greenFrac: number;
  yellowFrac: number;
  brownFrac: number;
  whiteFrac: number;
  orangeFrac: number;
  darkSpotFrac: number;
  plantFrac: number;
  affectedFrac: number; // share of plant pixels that look diseased
  spotCount: number;
}

export interface ImageCheck {
  ok: boolean;
  blocking: string[]; // i18n keys under doctor.checks.*
  warnings: string[]; // i18n keys under doctor.checks.*
  signals: ImageSignals | null;
  suggested: SymptomId[];
}

export interface DiagnosisCandidate {
  id: string; // disease id
  confidence: number; // 0-1
  matched: SymptomId[];
  missing: SymptomId[];
}

export interface Diagnosis {
  id: string;
  createdAt: string;
  cropId: CropId;
  thumb: string; // small data url
  symptoms: SymptomId[];
  reliable: boolean;
  top: DiagnosisCandidate | null;
  alternatives: DiagnosisCandidate[];
  severity: 'mild' | 'moderate' | 'severe' | null;
  weatherFavourable: boolean | null;
  imageWarnings: string[];
  extra: { location: string; plantAge: string; duration: string; recentSpray: string; notes: string };
  ai?: AiDiagnosis | null;
}

export interface AiDiagnosis {
  isPlant: boolean;
  imageQuality: 'good' | 'poor';
  plantName: string;
  diseaseName: string;
  scientificName: string;
  confidence: number;
  severity: string;
  symptoms: string[];
  explanation: string;
  alternatives: string[];
  immediateSteps: string[];
  organicTreatment: string[];
  chemicalTreatment: string[];
  prevention: string[];
  reliable: boolean;
}

export interface SavedReport {
  id: string;
  kind: 'plan' | 'diagnosis';
  refId: string;
  title: string;
  createdAt: string;
}
