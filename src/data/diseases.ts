import type { CropId, DiseaseType, SymptomId } from '../types';

/**
 * Plant health knowledge base.
 * signs: symptom -> weight (3 = hallmark, 2 = common, 1 = sometimes).
 * key: hallmark symptoms; if none is reported the candidate is down-weighted.
 * chemicals: active ingredients only (no brand names, no invented doses). The app always tells the
 * farmer to use a CIB&RC-registered product at the label dose.
 * favours: weather that favours the problem, used with live weather when available.
 */
export interface DiseaseData {
  id: string;
  type: DiseaseType;
  scientific: string;
  crops: CropId[] | 'all';
  signs: Partial<Record<SymptomId, 1 | 2 | 3>>;
  key: SymptomId[];
  favours: 'humidCool' | 'humidWarm' | 'dryHot' | 'wet' | 'any';
  immediate: string[]; // action keys -> doctor.actions.*
  biological: string[]; // agent names (kept untranslated)
  organic: string[]; // organic keys -> doctor.organic.*
  chemicals: string[]; // active ingredients (kept untranslated)
  prevention: string[]; // prevention keys -> doctor.prevent.*
  curable: boolean;
}

const ALL: 'all' = 'all';

export const DISEASES: DiseaseData[] = [
  // ---------- Fungal ----------
  {
    id: 'blast', type: 'fungal', scientific: 'Magnaporthe oryzae (Pyricularia)', crops: ['rice', 'ragi'],
    signs: { spindleSpots: 3, brownSpots: 2, dryTips: 1 }, key: ['spindleSpots'], favours: 'humidWarm',
    immediate: ['removeInfected', 'stopExtraNitrogen', 'keepWaterLevel'], biological: ['Pseudomonas fluorescens'],
    organic: ['neemOil'], chemicals: ['Tricyclazole', 'Azoxystrobin', 'Isoprothiolane'],
    prevention: ['resistantVariety', 'seedTreatment', 'balancedNitrogen', 'cleanField'], curable: true,
  },
  {
    id: 'brownSpot', type: 'fungal', scientific: 'Bipolaris oryzae', crops: ['rice'],
    signs: { brownSpots: 3, yellowLeaves: 1 }, key: ['brownSpots'], favours: 'humidWarm',
    immediate: ['removeInfected', 'correctNutrients'], biological: ['Pseudomonas fluorescens'],
    organic: ['neemOil'], chemicals: ['Mancozeb', 'Propiconazole'],
    prevention: ['seedTreatment', 'balancedFertilizer', 'cleanField'], curable: true,
  },
  {
    id: 'sheathBlight', type: 'fungal', scientific: 'Rhizoctonia solani', crops: ['rice'],
    signs: { stemRot: 3, brownSpots: 2, wilting: 1 }, key: ['stemRot'], favours: 'humidWarm',
    immediate: ['drainExcessWater', 'stopExtraNitrogen', 'removeInfected'], biological: ['Trichoderma harzianum', 'Pseudomonas fluorescens'],
    organic: ['trichodermaFym'], chemicals: ['Hexaconazole', 'Validamycin', 'Thifluzamide'],
    prevention: ['wideSpacing', 'balancedNitrogen', 'cleanField'], curable: true,
  },
  {
    id: 'rust', type: 'fungal', scientific: 'Puccinia spp.', crops: ['wheat', 'groundnut', 'soybean'],
    signs: { rustPustules: 3, yellowLeaves: 1, dryTips: 1 }, key: ['rustPustules'], favours: 'humidCool',
    immediate: ['removeInfected', 'monitorSpread'], biological: [],
    organic: ['sulphurDust'], chemicals: ['Propiconazole', 'Tebuconazole'],
    prevention: ['resistantVariety', 'timelySowing', 'cleanField'], curable: true,
  },
  {
    id: 'powderyMildew', type: 'fungal', scientific: 'Erysiphe / Blumeria spp.', crops: ['wheat', 'moong', 'mustard', 'chilli'],
    signs: { whitePowder: 3, yellowLeaves: 1, curling: 1 }, key: ['whitePowder'], favours: 'dryHot',
    immediate: ['removeInfected', 'improveAirflow'], biological: ['Bacillus subtilis'],
    organic: ['sulphurDust', 'buttermilkSpray'], chemicals: ['Wettable sulphur', 'Hexaconazole'],
    prevention: ['resistantVariety', 'wideSpacing', 'cleanField'], curable: true,
  },
  {
    id: 'leafBlight', type: 'fungal', scientific: 'Exserohilum turcicum / Alternaria spp.', crops: ['maize', 'jowar', 'mustard'],
    signs: { brownSpots: 3, ringSpots: 2, dryTips: 1, yellowLeaves: 1 }, key: ['brownSpots', 'ringSpots'], favours: 'humidCool',
    immediate: ['removeInfected', 'avoidOverhead'], biological: ['Trichoderma harzianum'],
    organic: ['neemOil'], chemicals: ['Mancozeb', 'Azoxystrobin'],
    prevention: ['resistantVariety', 'cropRotation', 'cleanField'], curable: true,
  },
  {
    id: 'downyMildew', type: 'fungal', scientific: 'Sclerospora graminicola', crops: ['bajra'],
    signs: { downyGrowth: 3, yellowLeaves: 2, stunted: 2 }, key: ['downyGrowth'], favours: 'humidWarm',
    immediate: ['uprootInfected', 'improveDrainage'], biological: ['Trichoderma harzianum'],
    organic: ['trichodermaFym'], chemicals: ['Metalaxyl (seed treatment)', 'Metalaxyl + Mancozeb'],
    prevention: ['resistantVariety', 'seedTreatment', 'cropRotation'], curable: false,
  },
  {
    id: 'fusariumWilt', type: 'fungal', scientific: 'Fusarium oxysporum / F. udum', crops: ['tur', 'chickpea', 'tomato', 'chilli'],
    signs: { wilting: 3, yellowLeaves: 2, rootRot: 1, yellowOld: 1 }, key: ['wilting'], favours: 'any',
    immediate: ['uprootInfected', 'avoidWaterStress'], biological: ['Trichoderma viride', 'Pseudomonas fluorescens'],
    organic: ['trichodermaFym'], chemicals: ['Carbendazim (seed treatment)'],
    prevention: ['resistantVariety', 'cropRotation', 'seedTreatment', 'soilSolarisation'], curable: false,
  },
  {
    id: 'tikka', type: 'fungal', scientific: 'Cercospora arachidicola / Phaeoisariopsis personata', crops: ['groundnut'],
    signs: { brownSpots: 3, ringSpots: 2, yellowLeaves: 1 }, key: ['brownSpots'], favours: 'humidWarm',
    immediate: ['removeInfected', 'monitorSpread'], biological: ['Pseudomonas fluorescens'],
    organic: ['neemOil'], chemicals: ['Chlorothalonil', 'Tebuconazole', 'Mancozeb'],
    prevention: ['cropRotation', 'resistantVariety', 'cleanField'], curable: true,
  },
  {
    id: 'collarRot', type: 'fungal', scientific: 'Sclerotium rolfsii / Aspergillus niger', crops: ['groundnut'],
    signs: { stemRot: 3, wilting: 2, rootRot: 1 }, key: ['stemRot'], favours: 'wet',
    immediate: ['uprootInfected', 'improveDrainage'], biological: ['Trichoderma viride'],
    organic: ['trichodermaFym'], chemicals: ['Tebuconazole', 'Carbendazim (seed treatment)'],
    prevention: ['seedTreatment', 'deepPloughing', 'cropRotation'], curable: false,
  },
  {
    id: 'redRot', type: 'fungal', scientific: 'Colletotrichum falcatum', crops: ['sugarcane'],
    signs: { redStem: 3, wilting: 2, dryTips: 2, yellowLeaves: 1 }, key: ['redStem'], favours: 'humidWarm',
    immediate: ['uprootInfected', 'improveDrainage'], biological: ['Trichoderma harzianum'],
    organic: ['trichodermaFym'], chemicals: ['Carbendazim (sett treatment)'],
    prevention: ['resistantVariety', 'healthySetts', 'cropRotation'], curable: false,
  },
  {
    id: 'earlyBlight', type: 'fungal', scientific: 'Alternaria solani', crops: ['tomato', 'potato'],
    signs: { ringSpots: 3, brownSpots: 2, yellowOld: 2 }, key: ['ringSpots'], favours: 'humidWarm',
    immediate: ['removeInfected', 'avoidOverhead', 'mulchSoil'], biological: ['Trichoderma harzianum', 'Bacillus subtilis'],
    organic: ['neemOil'], chemicals: ['Mancozeb', 'Chlorothalonil', 'Azoxystrobin'],
    prevention: ['cropRotation', 'stakePlants', 'cleanField'], curable: true,
  },
  {
    id: 'lateBlight', type: 'fungal', scientific: 'Phytophthora infestans', crops: ['tomato', 'potato'],
    signs: { waterSoaked: 3, downyGrowth: 2, brownSpots: 2, fruitRot: 2, wilting: 1 }, key: ['waterSoaked', 'downyGrowth'], favours: 'humidCool',
    immediate: ['removeInfected', 'destroyNotCompost', 'avoidOverhead'], biological: ['Bacillus subtilis'],
    organic: ['copperOrganic'], chemicals: ['Metalaxyl + Mancozeb', 'Cymoxanil + Mancozeb', 'Dimethomorph'],
    prevention: ['healthySeed', 'resistantVariety', 'forecastSpray'], curable: true,
  },
  {
    id: 'purpleBlotch', type: 'fungal', scientific: 'Alternaria porri', crops: ['onion'],
    signs: { ringSpots: 3, brownSpots: 2, dryTips: 2 }, key: ['ringSpots'], favours: 'humidWarm',
    immediate: ['removeInfected', 'avoidOverhead'], biological: ['Trichoderma harzianum'],
    organic: ['neemOil'], chemicals: ['Mancozeb', 'Tebuconazole'],
    prevention: ['cropRotation', 'cleanField', 'balancedFertilizer'], curable: true,
  },
  {
    id: 'anthracnose', type: 'fungal', scientific: 'Colletotrichum capsici', crops: ['chilli'],
    signs: { fruitRot: 3, brownSpots: 2, dryTips: 1 }, key: ['fruitRot'], favours: 'humidWarm',
    immediate: ['removeInfected', 'pickInfectedFruit'], biological: ['Pseudomonas fluorescens', 'Trichoderma harzianum'],
    organic: ['neemOil'], chemicals: ['Azoxystrobin', 'Propiconazole'],
    prevention: ['seedTreatment', 'healthySeed', 'cleanField'], curable: true,
  },
  // ---------- Bacterial ----------
  {
    id: 'bacterialBlight', type: 'bacterial', scientific: 'Xanthomonas oryzae pv. oryzae', crops: ['rice'],
    signs: { dryTips: 3, yellowLeaves: 2, waterSoaked: 2, wilting: 1 }, key: ['dryTips', 'waterSoaked'], favours: 'humidWarm',
    immediate: ['drainExcessWater', 'stopExtraNitrogen', 'removeInfected'], biological: ['Pseudomonas fluorescens'],
    organic: ['freshCowDung'], chemicals: ['Copper hydroxide', 'Copper oxychloride'],
    prevention: ['resistantVariety', 'balancedNitrogen', 'cleanField'], curable: false,
  },
  {
    id: 'bacterialWilt', type: 'bacterial', scientific: 'Ralstonia solanacearum', crops: ['tomato', 'chilli', 'potato'],
    signs: { wiltGreen: 3, wilting: 2, rootRot: 1 }, key: ['wiltGreen'], favours: 'humidWarm',
    immediate: ['uprootInfected', 'avoidWaterStress', 'disinfectTools'], biological: ['Pseudomonas fluorescens'],
    organic: ['trichodermaFym'], chemicals: [],
    prevention: ['resistantVariety', 'cropRotation', 'soilSolarisation', 'raisedBeds'], curable: false,
  },
  // ---------- Viral ----------
  {
    id: 'mosaicVirus', type: 'viral', scientific: 'Begomovirus (YMV) / Sterility mosaic virus', crops: ['moong', 'soybean', 'tur'],
    signs: { mosaic: 3, yellowLeaves: 2, stunted: 2, insectsSeen: 1 }, key: ['mosaic'], favours: 'dryHot',
    immediate: ['uprootInfected', 'controlVector'], biological: ['Verticillium lecanii'],
    organic: ['neemOil', 'yellowStickyTraps'], chemicals: ['Thiamethoxam (vector control)', 'Imidacloprid (vector control)'],
    prevention: ['resistantVariety', 'yellowStickyTraps', 'removeWeedHosts'], curable: false,
  },
  {
    id: 'leafCurlVirus', type: 'viral', scientific: 'Tomato / Chilli / Cotton leaf curl begomovirus', crops: ['tomato', 'chilli', 'cotton'],
    signs: { curling: 3, stunted: 2, insectsSeen: 2, yellowLeaves: 1 }, key: ['curling'], favours: 'dryHot',
    immediate: ['uprootInfected', 'controlVector'], biological: ['Verticillium lecanii'],
    organic: ['neemOil', 'yellowStickyTraps'], chemicals: ['Flonicamid (vector control)', 'Pyriproxyfen (vector control)'],
    prevention: ['resistantVariety', 'nurseryNet', 'removeWeedHosts', 'yellowStickyTraps'], curable: false,
  },
  // ---------- Pests ----------
  {
    id: 'stemBorer', type: 'pest', scientific: 'Scirpophaga / Chilo spp.', crops: ['rice', 'maize', 'jowar', 'ragi', 'sugarcane'],
    signs: { deadHeart: 3, boreHoles: 2, larvaeSeen: 2, wilting: 1 }, key: ['deadHeart'], favours: 'any',
    immediate: ['pullDeadHearts', 'pheromoneTraps', 'lightTraps'], biological: ['Trichogramma japonicum (egg parasitoid)'],
    organic: ['nske'], chemicals: ['Chlorantraniliprole', 'Cartap hydrochloride'],
    prevention: ['clipSeedlingTips', 'cleanField', 'timelySowing'], curable: true,
  },
  {
    id: 'planthopper', type: 'pest', scientific: 'Nilaparvata lugens', crops: ['rice'],
    signs: { insectsSeen: 3, wilting: 2, dryTips: 2, yellowLeaves: 1 }, key: ['insectsSeen'], favours: 'humidWarm',
    immediate: ['drainExcessWater', 'stopExtraNitrogen', 'alleyways'], biological: ['Beauveria bassiana', 'Metarhizium anisopliae'],
    organic: ['neemOil'], chemicals: ['Pymetrozine', 'Triflumezopyrim', 'Dinotefuran'],
    prevention: ['balancedNitrogen', 'alleyways', 'resistantVariety'], curable: true,
  },
  {
    id: 'aphids', type: 'pest', scientific: 'Aphididae (e.g. Lipaphis erysimi)', crops: ['wheat', 'mustard', 'potato'],
    signs: { insectsSeen: 3, sticky: 2, curling: 2, yellowLeaves: 1 }, key: ['insectsSeen'], favours: 'humidCool',
    immediate: ['removeInfected', 'yellowStickyTraps'], biological: ['Verticillium lecanii', 'Coccinellid beetles (ladybirds)'],
    organic: ['neemOil', 'nske'], chemicals: ['Imidacloprid', 'Thiamethoxam'],
    prevention: ['timelySowing', 'yellowStickyTraps', 'balancedNitrogen'], curable: true,
  },
  {
    id: 'fallArmyworm', type: 'pest', scientific: 'Spodoptera frugiperda', crops: ['maize', 'jowar'],
    signs: { holes: 3, larvaeSeen: 3, deadHeart: 1 }, key: ['holes', 'larvaeSeen'], favours: 'any',
    immediate: ['handpickLarvae', 'sandInWhorl', 'pheromoneTraps'], biological: ['Metarhizium rileyi', 'Bacillus thuringiensis var. kurstaki', 'SfNPV'],
    organic: ['nske'], chemicals: ['Emamectin benzoate', 'Chlorantraniliprole', 'Spinetoram'],
    prevention: ['timelySowing', 'intercropPulses', 'pheromoneTraps'], curable: true,
  },
  {
    id: 'shootFly', type: 'pest', scientific: 'Atherigona soccata', crops: ['jowar', 'bajra'],
    signs: { deadHeart: 3, stunted: 1 }, key: ['deadHeart'], favours: 'any',
    immediate: ['pullDeadHearts', 'fishmealTraps'], biological: [],
    organic: ['nske'], chemicals: ['Thiamethoxam (seed treatment)', 'Imidacloprid (seed treatment)'],
    prevention: ['timelySowing', 'seedTreatment', 'higherSeedRate'], curable: true,
  },
  {
    id: 'podBorer', type: 'pest', scientific: 'Helicoverpa armigera', crops: ['tur', 'chickpea', 'soybean'],
    signs: { boreHoles: 3, larvaeSeen: 3, holes: 2 }, key: ['boreHoles', 'larvaeSeen'], favours: 'any',
    immediate: ['handpickLarvae', 'pheromoneTraps', 'birdPerches'], biological: ['HaNPV', 'Bacillus thuringiensis var. kurstaki'],
    organic: ['nske'], chemicals: ['Emamectin benzoate', 'Chlorantraniliprole', 'Indoxacarb'],
    prevention: ['pheromoneTraps', 'birdPerches', 'intercropPulses'], curable: true,
  },
  {
    id: 'fruitBorer', type: 'pest', scientific: 'Helicoverpa armigera', crops: ['tomato'],
    signs: { boreHoles: 3, larvaeSeen: 2, fruitRot: 1 }, key: ['boreHoles'], favours: 'any',
    immediate: ['pickInfectedFruit', 'pheromoneTraps', 'handpickLarvae'], biological: ['HaNPV', 'Bacillus thuringiensis var. kurstaki', 'Trichogramma chilonis'],
    organic: ['nske'], chemicals: ['Chlorantraniliprole', 'Emamectin benzoate', 'Indoxacarb'],
    prevention: ['marigoldTrap', 'pheromoneTraps', 'cleanField'], curable: true,
  },
  {
    id: 'pinkBollworm', type: 'pest', scientific: 'Pectinophora gossypiella', crops: ['cotton'],
    signs: { boreHoles: 3, fruitRot: 1, larvaeSeen: 2 }, key: ['boreHoles'], favours: 'any',
    immediate: ['pickInfectedFruit', 'pheromoneTraps'], biological: ['Trichogramma bactrae'],
    organic: ['nske'], chemicals: ['Emamectin benzoate', 'Profenofos', 'Chlorantraniliprole'],
    prevention: ['timelySowing', 'destroyStalks', 'pheromoneTraps', 'shortDurationHybrid'], curable: true,
  },
  {
    id: 'whitefly', type: 'pest', scientific: 'Bemisia tabaci', crops: ['cotton', 'tomato', 'moong'],
    signs: { insectsSeen: 3, sticky: 2, yellowLeaves: 2, curling: 1 }, key: ['insectsSeen'], favours: 'dryHot',
    immediate: ['yellowStickyTraps', 'removeInfected'], biological: ['Verticillium lecanii', 'Beauveria bassiana'],
    organic: ['neemOil'], chemicals: ['Diafenthiuron', 'Flonicamid', 'Pyriproxyfen'],
    prevention: ['yellowStickyTraps', 'removeWeedHosts', 'balancedNitrogen'], curable: true,
  },
  {
    id: 'jassids', type: 'pest', scientific: 'Amrasca biguttula', crops: ['cotton'],
    signs: { curling: 2, yellowLeaves: 2, dryTips: 2, insectsSeen: 2 }, key: ['insectsSeen'], favours: 'humidWarm',
    immediate: ['yellowStickyTraps', 'monitorSpread'], biological: ['Verticillium lecanii'],
    organic: ['neemOil'], chemicals: ['Flonicamid', 'Thiamethoxam'],
    prevention: ['resistantVariety', 'balancedNitrogen'], curable: true,
  },
  {
    id: 'thrips', type: 'pest', scientific: 'Thrips tabaci / Scirtothrips dorsalis', crops: ['onion', 'chilli'],
    signs: { silvery: 3, curling: 2, dryTips: 1, insectsSeen: 1 }, key: ['silvery', 'curling'], favours: 'dryHot',
    immediate: ['blueStickyTraps', 'monitorSpread'], biological: ['Beauveria bassiana'],
    organic: ['neemOil'], chemicals: ['Fipronil', 'Spinosad', 'Spinetoram'],
    prevention: ['blueStickyTraps', 'barrierCrop', 'cleanField'], curable: true,
  },
  {
    id: 'mites', type: 'pest', scientific: 'Polyphagotarsonemus latus', crops: ['chilli'],
    signs: { curling: 3, stunted: 1, silvery: 1 }, key: ['curling'], favours: 'dryHot',
    immediate: ['removeInfected', 'waterSpray'], biological: [],
    organic: ['sulphurDust', 'neemOil'], chemicals: ['Wettable sulphur', 'Fenpyroximate', 'Spiromesifen'],
    prevention: ['cleanField', 'balancedNitrogen'], curable: true,
  },
  // ---------- Nutrient deficiencies ----------
  {
    id: 'nitrogenDef', type: 'nutrient', scientific: 'Nitrogen (N) deficiency', crops: ALL,
    signs: { yellowOld: 3, yellowLeaves: 2, stunted: 2 }, key: ['yellowOld'], favours: 'any',
    immediate: ['applyNitrogen'], biological: ['Azospirillum / Rhizobium biofertilizer'],
    organic: ['vermicompostTopdress', 'jeevamrut'], chemicals: ['Urea (46% N) top dressing'],
    prevention: ['soilTest', 'balancedFertilizer', 'greenManure'], curable: true,
  },
  {
    id: 'potassiumDef', type: 'nutrient', scientific: 'Potassium (K) deficiency', crops: ALL,
    signs: { dryTips: 3, yellowOld: 2, brownSpots: 1 }, key: ['dryTips'], favours: 'any',
    immediate: ['applyPotash'], biological: ['Potash mobilising bacteria (KMB)'],
    organic: ['woodAsh'], chemicals: ['Muriate of potash (MOP, 60% K2O)'],
    prevention: ['soilTest', 'balancedFertilizer'], curable: true,
  },
  {
    id: 'phosphorusDef', type: 'nutrient', scientific: 'Phosphorus (P) deficiency', crops: ALL,
    signs: { purpleLeaves: 3, stunted: 2 }, key: ['purpleLeaves'], favours: 'any',
    immediate: ['applyPhosphorus'], biological: ['Phosphate solubilising bacteria (PSB)'],
    organic: ['rockPhosphateFym'], chemicals: ['DAP / SSP (next sowing, basal)'],
    prevention: ['soilTest', 'balancedFertilizer'], curable: true,
  },
  {
    id: 'zincDef', type: 'nutrient', scientific: 'Zinc (Zn) deficiency', crops: ALL,
    signs: { interveinal: 2, brownSpots: 2, stunted: 2 }, key: ['interveinal'], favours: 'any',
    immediate: ['applyZinc'], biological: [],
    organic: ['fymRegular'], chemicals: ['Zinc sulphate (foliar or soil)'],
    prevention: ['soilTest', 'zincBasal'], curable: true,
  },
  {
    id: 'ironDef', type: 'nutrient', scientific: 'Iron (Fe) deficiency', crops: ALL,
    signs: { interveinal: 3, yellowLeaves: 2 }, key: ['interveinal'], favours: 'any',
    immediate: ['applyIron'], biological: [],
    organic: ['fymRegular'], chemicals: ['Ferrous sulphate (foliar)'],
    prevention: ['soilTest', 'avoidWaterlogging'], curable: true,
  },
  // ---------- Abiotic ----------
  {
    id: 'waterStress', type: 'abiotic', scientific: 'Drought / heat stress', crops: ALL,
    signs: { wilting: 3, curling: 2, dryTips: 2 }, key: ['wilting'], favours: 'dryHot',
    immediate: ['irrigateNow', 'mulchSoil'], biological: [],
    organic: ['mulchSoilOrganic'], chemicals: [],
    prevention: ['scheduleIrrigation', 'mulchSoil'], curable: true,
  },
  {
    id: 'waterlogging', type: 'abiotic', scientific: 'Excess water / poor drainage', crops: ALL,
    signs: { yellowLeaves: 2, wilting: 2, rootRot: 3, stunted: 1 }, key: ['rootRot'], favours: 'wet',
    immediate: ['drainExcessWater', 'improveDrainage'], biological: ['Trichoderma viride'],
    organic: ['trichodermaFym'], chemicals: [],
    prevention: ['raisedBeds', 'improveDrainage'], curable: true,
  },
];

export const diseaseById = (id: string) => DISEASES.find((d) => d.id === id);

export const SYMPTOMS: SymptomId[] = [
  'yellowLeaves', 'yellowOld', 'interveinal', 'brownSpots', 'ringSpots', 'spindleSpots', 'waterSoaked',
  'whitePowder', 'downyGrowth', 'rustPustules', 'mosaic', 'curling', 'silvery', 'purpleLeaves', 'dryTips',
  'wilting', 'wiltGreen', 'stunted', 'holes', 'boreHoles', 'deadHeart', 'insectsSeen', 'larvaeSeen', 'sticky',
  'fruitRot', 'stemRot', 'redStem', 'rootRot',
];

/** Recovery schedule templates by problem type: [dayLabelKey, actionKey]. */
export const RECOVERY: Record<DiseaseType, { days: string; action: string }[]> = {
  fungal: [
    { days: 'd1', action: 'fungal1' }, { days: 'd2_3', action: 'fungal2' }, { days: 'd7_10', action: 'fungal3' },
    { days: 'd14', action: 'fungal4' }, { days: 'd21', action: 'fungal5' },
  ],
  bacterial: [
    { days: 'd1', action: 'bacterial1' }, { days: 'd2_3', action: 'bacterial2' }, { days: 'd7', action: 'bacterial3' },
    { days: 'd14', action: 'bacterial4' },
  ],
  viral: [
    { days: 'd1', action: 'viral1' }, { days: 'd2_3', action: 'viral2' }, { days: 'd7', action: 'viral3' },
    { days: 'd14_21', action: 'viral4' },
  ],
  pest: [
    { days: 'd1', action: 'pest1' }, { days: 'd3', action: 'pest2' }, { days: 'd7', action: 'pest3' },
    { days: 'd14', action: 'pest4' },
  ],
  nutrient: [
    { days: 'd1', action: 'nutrient1' }, { days: 'd7', action: 'nutrient2' }, { days: 'd14', action: 'nutrient3' },
    { days: 'd21', action: 'nutrient4' },
  ],
  abiotic: [
    { days: 'd1', action: 'abiotic1' }, { days: 'd2_3', action: 'abiotic2' }, { days: 'd7', action: 'abiotic3' },
  ],
};
