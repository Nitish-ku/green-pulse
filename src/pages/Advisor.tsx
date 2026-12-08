import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Droplets, FileUp, Layers, MapPin, RotateCcw, Settings2, Sprout, History } from 'lucide-react';
import { useI18n } from '../i18n';
import { useStore } from '../state/store';
import { Page } from '../components/Layout';
import { Button, ChoiceGroup, ErrorBox, Notice, SelectInput, Spinner, TextInput } from '../components/ui';
import { STATES, stateByCode } from '../data/states';
import { CROP_IDS } from '../data/crops';
import type {
  AdvisorInput, AreaUnit, DurationPref, FarmingType, IrrigationSource, IrrigationSystem, MoistureLevel, NutrientLevel,
  Objective, PrevProblem, SeasonPref, SoilType, WaterAvail, ClimateData, GeoPlace, CropPlan,
} from '../types';
import { fetchClimate, fetchWeather, geocode, stateBaselineClimate } from '../lib/weather';
import { generatePlan, normalizeInput } from '../lib/advisor';
import { errorKey } from '../lib/net';
import { toAcres } from '../lib/units';

type StepId = 'land' | 'soil' | 'previous' | 'water' | 'prefs';
const STEPS: { id: StepId; icon: typeof MapPin }[] = [
  { id: 'land', icon: MapPin }, { id: 'soil', icon: Layers }, { id: 'previous', icon: History }, { id: 'water', icon: Droplets }, { id: 'prefs', icon: Settings2 },
];

type Errors = Partial<Record<keyof AdvisorInput, string>>;

export function validateInput(raw: AdvisorInput): Errors {
  const i = normalizeInput(raw);
  const e: Errors = {};
  const area = parseFloat(i.area);
  if (!i.area.trim() || !isFinite(area) || area <= 0) e.area = 'advisor.validation.area';
  else if (toAcres(i) > 10000) e.area = 'advisor.validation.areaMax';
  if (i.unit === 'bigha' && !(parseFloat(i.bighaToAcre) > 0)) e.bighaToAcre = 'advisor.validation.bigha';
  if (!i.state) e.state = 'advisor.validation.state';
  if (!i.district.trim()) e.district = 'advisor.validation.district';
  if (i.pin.trim() && !/^\d{6}$/.test(i.pin.trim())) e.pin = 'advisor.validation.pin';
  if (i.ph.trim()) {
    const ph = parseFloat(i.ph);
    if (!isFinite(ph) || ph < 3 || ph > 11) e.ph = 'advisor.validation.ph';
  }
  if (i.budget.trim() && !(parseFloat(i.budget.replace(/,/g, '')) >= 0)) e.budget = 'advisor.validation.budget';
  if (i.fallowMonths.trim() && !(parseFloat(i.fallowMonths) >= 0)) e.fallowMonths = 'advisor.validation.fallow';
  return e;
}

const STEP_OF_FIELD: Partial<Record<keyof AdvisorInput, StepId>> = {
  area: 'land', bighaToAcre: 'land', state: 'land', district: 'land', pin: 'land', ph: 'soil', budget: 'prefs', fallowMonths: 'previous',
};

export default function Advisor() {
  const { t } = useI18n();
  const { input, setInput, resetInput, addPlan } = useStore();
  const nav = useNavigate();
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [fatal, setFatal] = useState<string | null>(null);
  const running = useRef(false);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);

  const set = <K extends keyof AdvisorInput>(k: K) => (v: AdvisorInput[K]) => {
    setInput({ [k]: v } as Partial<AdvisorInput>);
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };
  const txt = (k: keyof AdvisorInput) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => set(k)(e.target.value as never);
  const err = (k: keyof AdvisorInput) => (errors[k] ? t(errors[k]!) : undefined);

  const stateOptions = useMemo(
    () => [{ value: '', label: t('common.select') }, ...STATES.map((s) => ({ value: s.code, label: t(`states.${s.code}`) }))].sort((a, b) => (a.value === '' ? -1 : b.value === '' ? 1 : a.label.localeCompare(b.label))),
    [t],
  );
  const levelOpts = (['low', 'medium', 'high', 'unknown'] as NutrientLevel[]).map((v) => ({ value: v, label: t(`advisor.soil.levels.${v}`) }));

  const validateStep = (idx: number) => {
    const all = validateInput(input);
    const stepId = STEPS[idx].id;
    const mine = Object.fromEntries(Object.entries(all).filter(([k]) => STEP_OF_FIELD[k as keyof AdvisorInput] === stepId)) as Errors;
    setErrors((e) => ({ ...e, ...mine }));
    return Object.keys(mine).length === 0;
  };

  async function generate() {
    if (running.current) return; // duplicate request prevention
    const all = validateInput(input);
    setErrors(all);
    if (Object.keys(all).length) {
      const first = Object.keys(all)[0] as keyof AdvisorInput;
      const s = STEPS.findIndex((x) => x.id === STEP_OF_FIELD[first]);
      if (s >= 0) setStep(s);
      return;
    }
    running.current = true;
    setBusy(true);
    setFatal(null);
    try {
      setProgress('locate');
      let place: GeoPlace | null = null;
      let geoFailed = false;
      try {
        place = await geocode(input);
      } catch {
        geoFailed = true;
      }
      let climate: ClimateData | null = null;
      let weatherSummary: CropPlan['weatherSummary'] = null;
      if (place) {
        setProgress('weather');
        const [w, c] = await Promise.allSettled([fetchWeather(place), (setProgress('climate'), fetchClimate(place))]);
        if (w.status === 'fulfilled') {
          const d = w.value;
          weatherSummary = {
            rain7: Math.round(d.days.reduce((a, x) => a + x.rain, 0)),
            tMax: Math.max(...d.days.map((x) => x.tMax)),
            tMin: Math.min(...d.days.map((x) => x.tMin)),
            humidity: d.now.humidity,
          };
        }
        if (c.status === 'fulfilled') climate = c.value;
      }
      if (!climate) climate = stateBaselineClimate(input.state);
      setProgress('analyse');
      await new Promise((r) => setTimeout(r, 250));
      const plan = generatePlan(input, { place, climate, weatherSummary });
      if (!plan.recommendations.length) throw new Error('no-results');
      if (!place) plan.missingData.unshift(geoFailed ? 'geoFailed' : 'geoNotFound');
      addPlan(plan);
      if (mounted.current) nav(`/plan/${plan.id}`);
    } catch (e) {
      setFatal(t(errorKey(e)));
    } finally {
      running.current = false;
      setBusy(false);
      setProgress(null);
    }
  }

  const s = STEPS[step].id;
  const st = stateByCode(input.state);

  return (
    <Page narrow>
      <header className="mb-6">
        <h1 className="flex items-center gap-3 text-3xl sm:text-4xl font-extrabold text-forest-900"><Sprout className="h-9 w-9 text-leaf-600" />{t('advisor.title')}</h1>
        <p className="mt-2 text-muted">{t('advisor.intro')}</p>
      </header>

      <ol className="mb-6 grid grid-cols-5 gap-1.5" aria-label={t('advisor.stepOf', { n: step + 1, total: STEPS.length })}>
        {STEPS.map((x, i) => (
          <li key={x.id}>
            <button type="button" onClick={() => setStep(i)} aria-current={i === step ? 'step' : undefined}
              className={`w-full rounded-xl px-1 py-2.5 text-center transition ${i === step ? 'bg-forest-800 text-white' : i < step ? 'bg-leaf-100 text-forest-800' : 'bg-white border border-beige-200 text-muted'}`}>
              <x.icon className="mx-auto h-5 w-5" />
              <span className="mt-1 block text-[0.7rem] sm:text-sm font-semibold leading-tight">{t(`advisor.steps.${x.id}`)}</span>
            </button>
          </li>
        ))}
      </ol>

      <form className="card p-5 sm:p-8 space-y-6" onSubmit={(e) => { e.preventDefault(); generate(); }} noValidate>
        <p className="text-sm font-semibold text-leaf-600">{t('advisor.stepOf', { n: step + 1, total: STEPS.length })}</p>

        {s === 'land' && (
          <section className="space-y-5">
            <h2 className="text-2xl font-bold text-forest-900">{t('advisor.land.title')}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextInput label={t('advisor.land.area')} inputMode="decimal" value={input.area} onChange={txt('area')} error={err('area')} placeholder="2.5" />
              <SelectInput label={t('advisor.land.unit')} value={input.unit} onChange={(e) => {
                const unit = e.target.value as AreaUnit;
                setInput({ unit, ...(unit === 'bigha' && st ? { bighaToAcre: String(st.bigha) } : {}) });
              }} options={(['acre', 'hectare', 'bigha'] as AreaUnit[]).map((u) => ({ value: u, label: t(`advisor.land.${u}`) }))} />
              {input.unit === 'bigha' && (
                <TextInput label={t('advisor.land.bighaFactor')} inputMode="decimal" value={input.bighaToAcre} onChange={txt('bighaToAcre')} help={t('advisor.land.bighaHelp')} error={err('bighaToAcre')} />
              )}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectInput label={t('advisor.land.country')} value="India" disabled options={[{ value: 'India', label: t('advisor.land.india') }]} />
              <SelectInput label={t('advisor.land.state')} value={input.state} error={err('state')} options={stateOptions} onChange={(e) => {
                const code = e.target.value;
                const ns = stateByCode(code);
                setInput({ state: code, ...(ns && input.unit === 'bigha' ? { bighaToAcre: String(ns.bigha) } : {}) });
                setErrors((x) => ({ ...x, state: undefined }));
              }} />
              <TextInput label={t('advisor.land.district')} value={input.district} onChange={txt('district')} error={err('district')} autoComplete="address-level2" />
              <TextInput label={t('advisor.land.taluk')} value={input.taluk} onChange={txt('taluk')} optional />
              <TextInput label={t('advisor.land.village')} value={input.village} onChange={txt('village')} optional />
              <TextInput label={t('advisor.land.pin')} inputMode="numeric" maxLength={6} value={input.pin} onChange={txt('pin')} error={err('pin')} optional autoComplete="postal-code" />
            </div>
            <p className="text-sm text-muted flex gap-2"><MapPin className="h-4 w-4 mt-0.5 shrink-0" />{t('advisor.land.locHelp')}</p>
          </section>
        )}

        {s === 'soil' && (
          <section className="space-y-5">
            <h2 className="text-2xl font-bold text-forest-900">{t('advisor.soil.title')}</h2>
            <ChoiceGroup label={t('advisor.soil.type')} value={input.soilType} onChange={set('soilType')} columns={4}
              options={(['black', 'red', 'alluvial', 'sandy', 'clay', 'loamy', 'laterite', 'unknown'] as SoilType[]).map((v) => ({
                value: v, label: t(`advisor.soils.${v}`),
                icon: <span className="h-4 w-4 rounded-full shrink-0 border border-black/10" style={{ background: SOIL_COLORS[v] }} />,
              }))} />
            <div className="grid gap-4 sm:grid-cols-2">
              <TextInput label={t('advisor.soil.ph')} inputMode="decimal" value={input.ph} onChange={txt('ph')} help={t('advisor.soil.phHelp')} error={err('ph')} optional placeholder="6.5" />
              <SelectInput label={t('advisor.soil.moisture')} value={input.moisture} onChange={(e) => set('moisture')(e.target.value as MoistureLevel)} optional
                options={(['dry', 'moist', 'wet', 'unknown'] as MoistureLevel[]).map((v) => ({ value: v, label: t(`advisor.soil.moistures.${v}`) }))} />
              <SelectInput label={t('advisor.soil.n')} value={input.nitrogen} onChange={(e) => set('nitrogen')(e.target.value as NutrientLevel)} options={levelOpts} optional />
              <SelectInput label={t('advisor.soil.p')} value={input.phosphorus} onChange={(e) => set('phosphorus')(e.target.value as NutrientLevel)} options={levelOpts} optional />
              <SelectInput label={t('advisor.soil.k')} value={input.potassium} onChange={(e) => set('potassium')(e.target.value as NutrientLevel)} options={levelOpts} optional />
            </div>
            <div className="space-y-1.5">
              <p className="font-semibold">{t('advisor.soil.report')} <span className="text-sm font-normal text-muted">({t('common.optional')})</span></p>
              <label className="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-beige-200 bg-beige-50 p-4 hover:border-leaf-400">
                <FileUp className="h-6 w-6 text-forest-800" />
                <span className="text-sm">{input.soilReportName ? t('advisor.soil.uploaded', { name: input.soilReportName }) : t('advisor.soil.reportHelp')}</span>
                <input type="file" accept="image/*,application/pdf" className="sr-only" onChange={(e) => set('soilReportName')(e.target.files?.[0]?.name.slice(0, 80) || '')} />
              </label>
            </div>
          </section>
        )}

        {s === 'previous' && (
          <section className="space-y-5">
            <h2 className="text-2xl font-bold text-forest-900">{t('advisor.previous.title')}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectInput label={t('advisor.previous.crop')} value={input.prevCrop} onChange={(e) => set('prevCrop')(e.target.value as AdvisorInput['prevCrop'])}
                options={[
                  { value: 'unknown', label: t('common.dontKnow') },
                  { value: 'none', label: t('advisor.previous.none') },
                  ...CROP_IDS.map((id) => ({ value: id, label: t(`crops.${id}.name`) })),
                  { value: 'other', label: t('common.other') },
                ]} />
              {input.prevCrop === 'other' && <TextInput label={t('advisor.previous.otherName')} value={input.prevCropOther} onChange={txt('prevCropOther')} />}
              <SelectInput label={t('advisor.previous.season')} value={input.prevSeason} onChange={(e) => set('prevSeason')(e.target.value as AdvisorInput['prevSeason'])} optional
                options={(['unknown', 'kharif', 'rabi', 'zaid'] as const).map((v) => ({ value: v, label: t(`advisor.seasons.${v}`) }))} />
              <TextInput label={t('advisor.previous.yield')} value={input.prevYield} onChange={txt('prevYield')} help={t('advisor.previous.yieldHelp')} optional />
              <TextInput label={t('advisor.previous.fertilizer')} value={input.prevFertilizer} onChange={txt('prevFertilizer')} help={t('advisor.previous.fertilizerHelp')} optional />
              <TextInput label={t('advisor.previous.fallow')} inputMode="numeric" value={input.fallowMonths} onChange={txt('fallowMonths')} error={err('fallowMonths')} optional />
            </div>
            <fieldset>
              <legend className="font-semibold mb-2">{t('advisor.previous.problems')} <span className="text-sm font-normal text-muted">({t('common.optional')})</span></legend>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {(['fungal', 'bacterial', 'virus', 'pests', 'wilt', 'nematode', 'weeds'] as PrevProblem[]).map((p) => {
                  const on = input.prevProblems.includes(p);
                  return (
                    <label key={p} className={`flex items-center gap-2 rounded-xl border-2 px-3 py-2.5 min-h-[48px] cursor-pointer ${on ? 'border-leaf-500 bg-leaf-50' : 'border-beige-200 bg-white'}`}>
                      <input type="checkbox" className="h-5 w-5 accent-[#2f8a3e]" checked={on}
                        onChange={() => set('prevProblems')(on ? input.prevProblems.filter((x) => x !== p) : [...input.prevProblems, p])} />
                      <span className="first-letter:uppercase">{t(`advisor.problems.${p}`)}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          </section>
        )}

        {s === 'water' && (
          <section className="space-y-5">
            <h2 className="text-2xl font-bold text-forest-900">{t('advisor.water.title')}</h2>
            <ChoiceGroup label={t('advisor.water.availability')} value={input.water} onChange={set('water')}
              options={(['low', 'moderate', 'high'] as WaterAvail[]).map((v) => ({ value: v, label: t(`advisor.water.avail.${v}`), icon: <Droplets className={`h-4 w-4 ${v === 'low' ? 'text-sky-300' : v === 'moderate' ? 'text-sky-500' : 'text-sky-700'}`} /> }))} />
            <ChoiceGroup label={t('advisor.water.source')} value={input.source} onChange={set('source')}
              options={(['borewell', 'openwell', 'canal', 'river', 'rainwater', 'other'] as IrrigationSource[]).map((v) => ({ value: v, label: t(`advisor.water.sources.${v}`) }))} />
            <ChoiceGroup label={t('advisor.water.system')} value={input.system} onChange={set('system')}
              options={(['drip', 'sprinkler', 'flood', 'rainfed', 'other'] as IrrigationSystem[]).map((v) => ({ value: v, label: t(`advisor.water.systems.${v}`) }))} />
          </section>
        )}

        {s === 'prefs' && (
          <section className="space-y-5">
            <h2 className="text-2xl font-bold text-forest-900">{t('advisor.prefs.title')}</h2>
            <TextInput label={t('advisor.prefs.budget')} inputMode="numeric" value={input.budget} onChange={txt('budget')} help={t('advisor.prefs.budgetHelp')} error={err('budget')} optional placeholder="50000" />
            <ChoiceGroup label={t('advisor.prefs.objective')} value={input.objective} onChange={set('objective')}
              options={(['profit', 'yield', 'lowInvestment', 'waterSaving', 'sustainable'] as Objective[]).map((v) => ({ value: v, label: t(`advisor.prefs.objectives.${v}`) }))} />
            <ChoiceGroup label={t('advisor.prefs.duration')} value={input.duration} onChange={set('duration')} columns={2}
              options={(['short', 'medium', 'long', 'any'] as DurationPref[]).map((v) => ({ value: v, label: t(`advisor.prefs.durations.${v}`) }))} />
            <ChoiceGroup label={t('advisor.prefs.farming')} value={input.farmingType} onChange={set('farmingType')}
              options={(['conventional', 'integrated', 'organic'] as FarmingType[]).map((v) => ({ value: v, label: t(`advisor.prefs.farmings.${v}`) }))} />
            <ChoiceGroup label={t('advisor.prefs.season')} value={input.season} onChange={set('season')} columns={2}
              options={(['auto', 'kharif', 'rabi', 'zaid'] as SeasonPref[]).map((v) => ({ value: v, label: v === 'auto' ? t('advisor.prefs.seasonAuto') : t(`advisor.seasons.${v}`) }))} />
          </section>
        )}

        {Object.values(errors).some(Boolean) && <Notice tone="error" title={t('advisor.validation.fixErrors')} />}
        {fatal && <ErrorBox message={fatal} onRetry={generate} />}
        {busy && progress && (
          <div className="rounded-xl bg-leaf-50 border border-leaf-100 p-4">
            <Spinner label={`${t('advisor.generating')} ${t(`advisor.progress.${progress}`)}`} />
          </div>
        )}

        <div className="flex flex-col-reverse sm:flex-row gap-3 justify-between pt-2">
          <Button type="button" variant="ghost" onClick={() => setStep((x) => Math.max(0, x - 1))} disabled={step === 0} icon={<ArrowLeft className="h-5 w-5" />}>
            {t('common.previous')}
          </Button>
          <div className="flex flex-col sm:flex-row gap-3">
            {step < STEPS.length - 1 && (
              <Button type="button" variant="secondary" onClick={() => validateStep(step) && setStep((x) => x + 1)}>
                {t('common.next')} <ArrowRight className="h-5 w-5" />
              </Button>
            )}
            <Button type="submit" loading={busy} icon={<Sprout className="h-5 w-5" />} className="text-lg">
              {t('advisor.generate')}
            </Button>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-beige-200 pt-4 text-sm text-muted">
          <span>{t('advisor.keptData')}</span>
          <button type="button" className="inline-flex items-center gap-1 font-semibold text-forest-800 hover:underline" onClick={() => { resetInput(); setErrors({}); setStep(0); }}>
            <RotateCcw className="h-4 w-4" />{t('advisor.reset')}
          </button>
        </div>
      </form>
    </Page>
  );
}

const SOIL_COLORS: Record<SoilType, string> = {
  black: '#2b2622', red: '#a8442e', alluvial: '#c9b48a', sandy: '#e8d29b', clay: '#8a6a4f', loamy: '#6b4a2f', laterite: '#b5603a', unknown: 'repeating-linear-gradient(45deg,#ddd 0 3px,#fff 3px 6px)',
};
