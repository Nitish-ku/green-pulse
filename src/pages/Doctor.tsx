import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Camera, CheckCircle2, ImagePlus, Microscope, RefreshCw, ScanLine, Trash2, Upload, XCircle } from 'lucide-react';
import type { CropId, Diagnosis, SymptomId } from '../types';
import { useI18n } from '../i18n';
import { useStore } from '../state/store';
import { Page } from '../components/Layout';
import { Badge, Button, ErrorBox, Notice, SelectInput, Spinner, TextInput } from '../components/ui';
import { DiagnosisView, ExpertBox } from '../components/DiagnosisView';
import { useWeather } from '../components/WeatherCard';
import { CROP_IDS } from '../data/crops';
import { SYMPTOMS } from '../data/diseases';
import { prepareImage, ACCEPTED_TYPES, type PreparedImage } from '../lib/imageAnalysis';
import { diagnose } from '../lib/diagnosis';
import { fmtDate, uid } from '../lib/units';

export default function Doctor() {
  const { t, lang } = useI18n();
  const [params] = useSearchParams();
  const { addDiagnosis, diagnoses, plans } = useStore();
  const [file, setFile] = useState<File | null>(null);
  const [prep, setPrep] = useState<PreparedImage | null>(null);
  const [checking, setChecking] = useState(false);
  const [plantPart, setPlantPart] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const qCrop = params.get('crop');
  const [crop, setCrop] = useState<CropId | ''>(qCrop && (CROP_IDS as string[]).includes(qCrop) ? (qCrop as CropId) : '');
  const [symptoms, setSymptoms] = useState<SymptomId[]>([]);
  const [fromPhoto, setFromPhoto] = useState<SymptomId[]>([]);
  const [extra, setExtra] = useState({ location: '', plantAge: '', duration: '', recentSpray: '', notes: '' });
  const [errors, setErrors] = useState<string[]>([]);
  const [result, setResult] = useState<Diagnosis | null>(null);
  const [fatal, setFatal] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const fromPhotoRef = useRef<SymptomId[]>([]);
  const resultRef = useRef<HTMLDivElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  // Weather is used only when the farmer types a location that matches their saved plan location. Never assumed.
  const place = useMemo(() => {
    const p = plans[0]?.place;
    const typed = extra.location.trim().toLowerCase();
    if (!p || typed.length < 3) return null;
    const names = [p.name, p.admin2, plans[0]?.input.district, plans[0]?.input.taluk, plans[0]?.input.village].filter(Boolean).map((x) => String(x).toLowerCase());
    return names.some((n) => n.length >= 3 && (typed.includes(n) || n.includes(typed))) ? p : null;
  }, [plans, extra.location]);
  const { data: weather } = useWeather(place);

  // re-run checks when the file or the "plant part" confirmation changes
  useEffect(() => {
    if (!file) { setPrep(null); return; }
    let alive = true;
    setChecking(true);
    prepareImage(file, plantPart)
      .then((p) => {
        if (!alive) { if (p.previewUrl) URL.revokeObjectURL(p.previewUrl); return; }
        setPrep((old) => { if (old?.previewUrl) URL.revokeObjectURL(old.previewUrl); return p; });
        setFromPhoto(p.check.suggested);
        setSymptoms((s) => Array.from(new Set([...s.filter((x) => !fromPhotoRef.current.includes(x)), ...p.check.suggested])));
        fromPhotoRef.current = p.check.suggested;
      })
      .catch(() => alive && setPrep({ check: { ok: false, blocking: ['notImage'], warnings: [], signals: null, suggested: [] }, previewUrl: '', thumb: '', aiData: '' }))
      .finally(() => alive && setChecking(false));
    return () => { alive = false; };
  }, [file, plantPart]);

  const pick = (f: File | undefined | null) => {
    if (!f) return;
    setResult(null);
    setFatal(null);
    setErrors([]);
    setPlantPart(false);
    setFile(f);
  };
  const removeImage = () => {
    if (prep?.previewUrl) URL.revokeObjectURL(prep.previewUrl);
    setFile(null); setPrep(null); setFromPhoto([]);
    setSymptoms((s) => s.filter((x) => !fromPhotoRef.current.includes(x)));
    fromPhotoRef.current = [];
  };

  function analyze() {
    if (busyRef.current) return;
    const errs: string[] = [];
    if (!prep || !prep.check.ok) errs.push('doctor.needPhoto');
    if (!crop) errs.push('doctor.cropRequired');
    if (!symptoms.length) errs.push('doctor.symptomsRequired');
    setErrors(errs);
    if (errs.length) return;
    busyRef.current = true;
    setBusy(true);
    setFatal(null);
    try {
      const r = diagnose({ cropId: crop as CropId, symptoms, signals: prep!.check.signals, weather, imageWarnings: prep!.check.warnings });
      const dx: Diagnosis = {
        id: uid(), createdAt: new Date().toISOString(), cropId: crop as CropId, thumb: prep!.thumb, symptoms: [...symptoms],
        imageWarnings: prep!.check.warnings, extra: { ...extra }, ai: null, ...r,
      };
      addDiagnosis(dx);
      setResult(dx);
      setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
    } catch {
      setFatal(t('doctor.analysisError'));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  const secondAnalysis = () => {
    removeImage();
    setResult(null);
    topRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const check = prep?.check;
  const live = result ? diagnoses.find((d) => d.id === result.id) ?? result : null;

  return (
    <Page>
      <div ref={topRef} />
      <header className="mb-6">
        <h1 className="flex items-center gap-3 text-3xl sm:text-4xl font-extrabold text-forest-900"><Microscope className="h-9 w-9 text-leaf-600" />{t('doctor.title')}</h1>
        <p className="mt-2 text-muted max-w-3xl">{t('doctor.intro')}</p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <div className="space-y-5">
          <section className="card p-5 space-y-4">
            {!file ? (
              <div
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => { e.preventDefault(); setDragOver(false); pick(e.dataTransfer.files?.[0]); }}
                className={`rounded-2xl border-2 border-dashed p-8 text-center transition ${dragOver ? 'border-leaf-500 bg-leaf-50' : 'border-beige-200 bg-beige-50'}`}
              >
                <Upload className="mx-auto h-12 w-12 text-leaf-600" />
                <p className="mt-3 text-lg font-semibold">{t('doctor.upload')}</p>
                <p className="text-sm text-muted">{t('doctor.formats')}</p>
                <div className="mt-5 flex flex-col sm:flex-row gap-3 justify-center">
                  <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-forest-800 px-5 py-3 font-semibold text-white hover:bg-forest-700">
                    <ImagePlus className="h-5 w-5" />{t('doctor.browse')}
                    <input type="file" accept={ACCEPTED_TYPES.join(',')} className="sr-only" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }} />
                  </label>
                  <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-sun-400 px-5 py-3 font-semibold text-forest-950">
                    <Camera className="h-5 w-5" />{t('doctor.camera')}
                    <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }} />
                  </label>
                </div>
                <p className="mt-5 text-sm text-muted">{t('doctor.tips')}</p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="relative overflow-hidden rounded-2xl bg-beige-100">
                  {prep?.previewUrl ? <img src={prep.previewUrl} alt="" className="max-h-80 w-full object-contain" /> : <div className="h-48" />}
                  {checking && <div className="absolute inset-0 flex items-center justify-center bg-white/70"><Spinner label={t('doctor.checking')} /></div>}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="danger" onClick={removeImage} icon={<Trash2 className="h-4 w-4" />}>{t('doctor.remove')}</Button>
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border-2 border-forest-800 px-4 py-2.5 font-semibold text-forest-800 hover:bg-leaf-50">
                    <RefreshCw className="h-4 w-4" />{t('doctor.another')}
                    <input type="file" accept={ACCEPTED_TYPES.join(',')} className="sr-only" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }} />
                  </label>
                </div>
                {check && !checking && (
                  <div className="space-y-2">
                    {check.ok && <p className="flex items-center gap-2 font-semibold text-leaf-600"><CheckCircle2 className="h-5 w-5" />{t('doctor.photoOk')}</p>}
                    {check.blocking.map((b) => <p key={b} className="flex items-start gap-2 font-medium text-red-700"><XCircle className="h-5 w-5 shrink-0 mt-0.5" />{t(`doctor.checks.${b}`)}</p>)}
                    {check.warnings.map((w) => <p key={w} className="text-sm text-amber-800">{t(`doctor.checks.${w}`)}</p>)}
                    {(check.blocking.includes('noPlant') || plantPart) && (
                      <label className="flex items-center gap-2 text-sm">
                        <input type="checkbox" className="h-5 w-5 accent-[#2f8a3e]" checked={plantPart} onChange={(e) => setPlantPart(e.target.checked)} />
                        {t('doctor.plantPart')}
                      </label>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>

          <section className="card p-5 space-y-4">
            <SelectInput label={t('doctor.crop')} value={crop} onChange={(e) => setCrop(e.target.value as CropId)}
              error={errors.includes('doctor.cropRequired') ? t('doctor.cropRequired') : undefined}
              options={[{ value: '', label: t('common.select') }, ...CROP_IDS.map((id) => ({ value: id, label: t(`crops.${id}.name`) }))]} />
            <fieldset>
              <legend className="font-semibold">{t('doctor.symptomsTitle')}</legend>
              <p className="text-sm text-muted mb-2">{t('doctor.symptomsHelp')}</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {SYMPTOMS.map((s) => {
                  const on = symptoms.includes(s);
                  return (
                    <label key={s} className={`flex items-start gap-2 rounded-xl border-2 px-3 py-2 min-h-[48px] cursor-pointer text-[0.95rem] ${on ? 'border-leaf-500 bg-leaf-50' : 'border-beige-200 bg-white'}`}>
                      <input type="checkbox" className="h-5 w-5 mt-0.5 accent-[#2f8a3e] shrink-0" checked={on} onChange={() => setSymptoms(on ? symptoms.filter((x) => x !== s) : [...symptoms, s])} />
                      <span>{t(`symptoms.${s}`)} {fromPhoto.includes(s) && <Badge tone="blue" className="ml-1 text-xs"><ScanLine className="h-3 w-3" />{t('doctor.fromPhoto')}</Badge>}</span>
                    </label>
                  );
                })}
              </div>
              {errors.includes('doctor.symptomsRequired') && <p className="mt-2 text-sm font-medium text-red-700">{t('doctor.symptomsRequired')}</p>}
            </fieldset>
            <details className="rounded-xl border border-beige-200 p-3">
              <summary className="cursor-pointer font-semibold">{t('doctor.moreInfo')}</summary>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <TextInput label={t('doctor.location')} value={extra.location} onChange={(e) => setExtra({ ...extra, location: e.target.value })} optional />
                <TextInput label={t('doctor.plantAge')} value={extra.plantAge} onChange={(e) => setExtra({ ...extra, plantAge: e.target.value })} optional />
                <TextInput label={t('doctor.duration')} value={extra.duration} onChange={(e) => setExtra({ ...extra, duration: e.target.value })} optional />
                <TextInput label={t('doctor.recentSpray')} value={extra.recentSpray} onChange={(e) => setExtra({ ...extra, recentSpray: e.target.value })} optional />
                <div className="sm:col-span-2">
                  <TextInput label={t('doctor.symptomsText')} value={extra.notes} onChange={(e) => setExtra({ ...extra, notes: e.target.value })} optional />
                </div>
              </div>
            </details>
            {errors.includes('doctor.needPhoto') && <Notice tone="error" title={t('doctor.needPhoto')} />}
            {fatal && <ErrorBox message={fatal} onRetry={analyze} />}
            <Button onClick={analyze} loading={busy || checking} className="w-full text-lg" icon={<Microscope className="h-5 w-5" />}>
              {busy ? t('doctor.analyzing') : t('doctor.analyze')}
            </Button>
          </section>
        </div>

        <div className="space-y-5" ref={resultRef}>
          {live ? (
            <>
              <DiagnosisView dx={live} aiImage={prep?.aiData} />
              <div className="card p-5 space-y-2 no-print">
                <h3 className="text-lg font-bold text-forest-900">{t('doctor.secondAnalysis')}</h3>
                <p className="text-sm text-muted">{t('doctor.secondHelp')}</p>
                <Button variant="secondary" onClick={secondAnalysis} icon={<RefreshCw className="h-4 w-4" />}>{t('doctor.another')}</Button>
              </div>
            </>
          ) : (
            <>
              <ExpertBox />
              {diagnoses.length > 0 && (
                <div className="card p-5">
                  <h3 className="text-lg font-bold text-forest-900 mb-3">{t('doctor.history')}</h3>
                  <ul className="space-y-2">
                    {diagnoses.slice(0, 5).map((d) => (
                      <li key={d.id}>
                        <Link to={`/diagnosis/${d.id}`} className="flex items-center gap-3 rounded-xl p-2 hover:bg-leaf-50">
                          {d.thumb ? <img src={d.thumb} alt="" className="h-12 w-12 rounded-lg object-cover" /> : <div className="h-12 w-12 rounded-lg bg-beige-100" />}
                          <div className="min-w-0">
                            <p className="font-semibold truncate">{d.reliable && d.top ? t(`diseases.${d.top.id}.name`) : t('dashboard.unreliable')}</p>
                            <p className="text-sm text-muted">{t(`crops.${d.cropId}.name`)} · {fmtDate(d.createdAt, lang)}</p>
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </Page>
  );
}
