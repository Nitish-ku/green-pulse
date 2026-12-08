import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { AdvisorInput, CropPlan, Diagnosis, SavedReport } from '../types';
import { load, save } from '../lib/storage';
import { uid } from '../lib/units';

export const EMPTY_INPUT: AdvisorInput = {
  area: '', unit: 'acre', bighaToAcre: '0.625', country: 'India', state: '', district: '', taluk: '', village: '', pin: '',
  soilType: 'unknown', ph: '', nitrogen: 'unknown', phosphorus: 'unknown', potassium: 'unknown', moisture: 'unknown', soilReportName: '',
  prevCrop: 'unknown', prevCropOther: '', prevSeason: 'unknown', prevYield: '', prevFertilizer: '', prevProblems: [], fallowMonths: '',
  water: 'moderate', source: 'borewell', system: 'flood',
  budget: '', duration: 'any', objective: 'profit', farmingType: 'conventional', season: 'auto',
};

const MAX_PLANS = 15;
const MAX_DIAG = 30;

interface Store {
  input: AdvisorInput;
  setInput: (patch: Partial<AdvisorInput>) => void;
  resetInput: () => void;
  plans: CropPlan[];
  addPlan: (p: CropPlan) => void;
  updatePlan: (p: CropPlan) => void;
  diagnoses: Diagnosis[];
  addDiagnosis: (d: Diagnosis) => void;
  updateDiagnosis: (d: Diagnosis) => void;
  reports: SavedReport[];
  saveReport: (r: Omit<SavedReport, 'id' | 'createdAt'>) => void;
  isSaved: (refId: string) => boolean;
  removeReport: (id: string) => void;
  clearAll: () => void;
  storageError: boolean;
}

const Ctx = createContext<Store | null>(null);

/** Saved data may be corrupt or from an older version: keep only entries with the expected shape. */
function loadList<T>(key: string, ok: (x: T) => boolean): T[] {
  const v = load<unknown>(key, []);
  if (!Array.isArray(v)) return [];
  return v.filter((x) => { try { return ok(x as T); } catch { return false; } }) as T[];
}

function loadInput(): AdvisorInput {
  const v = load<unknown>('gp.input', {});
  const out: AdvisorInput = { ...EMPTY_INPUT };
  if (v && typeof v === 'object') {
    for (const k of Object.keys(EMPTY_INPUT) as (keyof AdvisorInput)[]) {
      const x = (v as Record<string, unknown>)[k];
      if (typeof x === typeof EMPTY_INPUT[k] && Array.isArray(x) === Array.isArray(EMPTY_INPUT[k])) (out as unknown as Record<string, unknown>)[k] = x;
    }
  }
  out.prevProblems = out.prevProblems.filter((p) => typeof p === 'string');
  return out;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [input, setInputState] = useState<AdvisorInput>(() => loadInput());
  const [plans, setPlans] = useState<CropPlan[]>(() => loadList('gp.plans', (p: CropPlan) => !!p?.id && Array.isArray(p.recommendations) && p.recommendations.length > 0 && !!p.input));
  const [diagnoses, setDiagnoses] = useState<Diagnosis[]>(() => loadList('gp.diagnoses', (d: Diagnosis) => !!d?.id && !!d.cropId && Array.isArray(d.symptoms) && Array.isArray(d.alternatives)));
  const [reports, setReports] = useState<SavedReport[]>(() => loadList('gp.reports', (r: SavedReport) => !!r?.id && !!r.refId && (r.kind === 'plan' || r.kind === 'diagnosis')));
  const [storageError, setStorageError] = useState(false);

  useEffect(() => { save('gp.input', input); }, [input]);
  useEffect(() => { if (!save('gp.plans', plans)) setStorageError(true); }, [plans]);
  useEffect(() => {
    if (!save('gp.diagnoses', diagnoses)) {
      // storage full: drop thumbnails of the oldest half and retry once
      const slim = diagnoses.map((d, i) => (i > diagnoses.length / 2 ? { ...d, thumb: '' } : d));
      if (!save('gp.diagnoses', slim)) setStorageError(true);
    }
  }, [diagnoses]);
  useEffect(() => { save('gp.reports', reports); }, [reports]);

  const setInput = useCallback((patch: Partial<AdvisorInput>) => setInputState((p) => ({ ...p, ...patch })), []);
  const resetInput = useCallback(() => setInputState(EMPTY_INPUT), []);
  const addPlan = useCallback((p: CropPlan) => setPlans((ps) => [p, ...ps.filter((x) => x.id !== p.id)].slice(0, MAX_PLANS)), []);
  // remove saved reports whose plan or diagnosis was dropped by the size caps
  useEffect(() => {
    setReports((rs) => {
      const keep = rs.filter((r) => (r.kind === 'plan' ? plans.some((p) => p.id === r.refId) : diagnoses.some((d) => d.id === r.refId)));
      return keep.length === rs.length ? rs : keep;
    });
  }, [plans, diagnoses]);
  const updatePlan = useCallback((p: CropPlan) => setPlans((ps) => ps.map((x) => (x.id === p.id ? p : x))), []);
  const addDiagnosis = useCallback((d: Diagnosis) => setDiagnoses((ds) => [d, ...ds].slice(0, MAX_DIAG)), []);
  const updateDiagnosis = useCallback((d: Diagnosis) => setDiagnoses((ds) => ds.map((x) => (x.id === d.id ? d : x))), []);
  const saveReport = useCallback((r: Omit<SavedReport, 'id' | 'createdAt'>) => setReports((rs) =>
    rs.some((x) => x.refId === r.refId) ? rs : [{ ...r, id: uid(), createdAt: new Date().toISOString() }, ...rs]), []);
  const removeReport = useCallback((id: string) => setReports((rs) => rs.filter((r) => r.id !== id)), []);
  const clearAll = useCallback(() => {
    setPlans([]); setDiagnoses([]); setReports([]); setInputState(EMPTY_INPUT);
  }, []);

  const value = useMemo<Store>(() => ({
    input, setInput, resetInput, plans, addPlan, updatePlan, diagnoses, addDiagnosis, updateDiagnosis, reports, saveReport,
    isSaved: (refId) => reports.some((r) => r.refId === refId), removeReport, clearAll, storageError,
  }), [input, setInput, resetInput, plans, addPlan, updatePlan, diagnoses, addDiagnosis, updateDiagnosis, reports, saveReport, removeReport, clearAll, storageError]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useStore outside provider');
  return c;
}
