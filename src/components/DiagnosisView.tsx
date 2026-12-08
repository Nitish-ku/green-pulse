import { useEffect, useState } from 'react';
import { AlertOctagon, BookmarkCheck, BookmarkPlus, Bot, CalendarCheck, FlaskConical, Leaf, Microscope, Phone, ShieldCheck, Siren, Sprout, Zap } from 'lucide-react';
import type { Diagnosis, DiagnosisCandidate } from '../types';
import { diseaseById, RECOVERY } from '../data/diseases';
import { useI18n } from '../i18n';
import { useStore } from '../state/store';
import { aiDiagnose, getCapabilities } from '../lib/market';
import { errorKey } from '../lib/net';
import { Badge, Button, Notice, Spinner } from './ui';

function confLevel(c: number) {
  return c >= 0.7 ? 'high' : c >= 0.5 ? 'medium' : 'low';
}

export function ExpertBox() {
  const { t } = useI18n();
  return (
    <div className="card p-5 bg-forest-900 text-white space-y-3">
      <h3 className="flex items-center gap-2 text-xl font-bold"><Siren className="h-5 w-5 text-sun-400" />{t('doctor.expertTitle')}</h3>
      <p className="text-leaf-100/90">{t('doctor.expertText')}</p>
      <div className="flex flex-col sm:flex-row gap-2">
        <a href="tel:18001801551" className="inline-flex items-center justify-center gap-2 rounded-xl bg-sun-400 px-4 py-3 font-bold text-forest-950"><Phone className="h-5 w-5" />{t('doctor.callKcc')}</a>
        <a href="https://kvk.icar.gov.in/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center rounded-xl border-2 border-white/60 px-4 py-3 font-semibold">{t('doctor.findKvk')}</a>
      </div>
    </div>
  );
}

function CandidateLine({ c }: { c: DiagnosisCandidate }) {
  const { t } = useI18n();
  const d = diseaseById(c.id)!;
  return (
    <div className="rounded-xl border border-beige-200 bg-white p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="font-semibold">{t(`diseases.${c.id}.name`)} <span className="text-sm font-normal text-muted">· {t(`diseaseTypes.${d.type}`)}</span></p>
        <Badge tone="gray">{Math.round(c.confidence * 100)}%</Badge>
      </div>
      <p className="text-sm text-muted mt-1">{t(`diseases.${c.id}.about`)}</p>
      {c.matched.length > 0 && <p className="text-sm mt-1"><b>{t('doctor.matchedSigns')}:</b> {c.matched.map((s) => t(`symptoms.${s}`)).join(', ')}</p>}
    </div>
  );
}

export function DiagnosisView({ dx, aiImage }: { dx: Diagnosis; aiImage?: string }) {
  const { t, lang } = useI18n();
  const { saveReport, isSaved, updateDiagnosis } = useStore();
  const [aiAvailable, setAiAvailable] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => { getCapabilities().then((c) => setAiAvailable(c.gemini)); }, []);

  const top = dx.top;
  const d = top ? diseaseById(top.id)! : null;
  const cropName = t(`crops.${dx.cropId}.name`);
  const saved = isSaved(dx.id);

  async function runAi() {
    if (aiBusy || !aiImage) return;
    setAiBusy(true);
    setAiError(null);
    try {
      const ai = await aiDiagnose({ image: aiImage, lang, crop: cropName, symptoms: dx.symptoms, notes: [dx.extra.notes, dx.extra.duration, dx.extra.recentSpray].filter(Boolean).join('; ') });
      updateDiagnosis({ ...dx, ai });
    } catch (e) {
      setAiError(`${t('doctor.aiFailed')} ${t(errorKey(e))}`);
    } finally {
      setAiBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row gap-4">
          {dx.thumb && <img src={dx.thumb} alt="" className="h-32 w-32 rounded-xl object-cover border border-beige-200" />}
          <div className="flex-1 space-y-2">
            <p className="text-sm font-bold uppercase tracking-wide text-leaf-600 flex items-center gap-2"><Microscope className="h-4 w-4" />{t('doctor.result')} · {cropName}</p>
            {dx.reliable && top && d ? (
              <>
                <p className="text-sm text-muted">{t('doctor.likely')}</p>
                <h2 className="text-3xl font-extrabold text-forest-900">{t(`diseases.${top.id}.name`)}</h2>
                <p className="text-sm text-muted"><i>{d.scientific}</i> · {t(`diseaseTypes.${d.type}`)}</p>
              </>
            ) : (
              <div className="flex items-start gap-3 rounded-xl bg-amber-50 border border-amber-200 p-4">
                <AlertOctagon className="h-6 w-6 text-amber-700 shrink-0" />
                <div>
                  <h2 className="text-xl font-bold text-amber-900">{t('doctor.unreliableTitle')}</h2>
                  <p className="text-amber-900">{t('doctor.unreliableText')}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {top && (
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-beige-50 border border-beige-200 p-3">
              <p className="text-sm text-muted">{t('doctor.confidence')}</p>
              <div className="flex items-center gap-3">
                <div className="h-3 flex-1 rounded-full bg-beige-200 overflow-hidden"><div className="h-full rounded-full bg-leaf-500" style={{ width: `${Math.round(top.confidence * 100)}%` }} /></div>
                <span className="font-bold">{Math.round(top.confidence * 100)}%</span>
              </div>
              <p className="text-sm font-semibold mt-1">{t(`doctor.confLevel.${confLevel(top.confidence)}`)}</p>
            </div>
            {dx.severity && (
              <div className="rounded-xl bg-beige-50 border border-beige-200 p-3">
                <p className="text-sm text-muted">{t('doctor.severity')}</p>
                <p className={`text-xl font-bold ${dx.severity === 'severe' ? 'text-red-700' : dx.severity === 'moderate' ? 'text-amber-700' : 'text-leaf-600'}`}>{t(`doctor.severities.${dx.severity}`)}</p>
              </div>
            )}
          </div>
        )}
        <p className="text-sm text-muted">{t('doctor.notCertain')}</p>
        {dx.imageWarnings.length > 0 && (
          <Notice tone="warn">{dx.imageWarnings.map((w) => t(`doctor.checks.${w}`)).join(' ')}</Notice>
        )}
      </div>

      {dx.reliable && top && d && (
        <>
          <div className="card p-5 space-y-2">
            <h3 className="text-xl font-bold text-forest-900">{t('doctor.why')}</h3>
            <p>{t(`diseases.${top.id}.about`)}</p>
            <p>{t('doctor.whyText', { matched: top.matched.map((s) => t(`symptoms.${s}`).toLowerCase()).join(', '), disease: t(`diseases.${top.id}.name`), crop: cropName })}</p>
            {top.missing.length > 0 && <p className="text-sm text-muted"><b>{t('doctor.missingSigns')}:</b> {top.missing.map((s) => t(`symptoms.${s}`)).join(', ')}</p>}
            {dx.weatherFavourable === true && <p className="text-sm font-medium text-amber-800">{t('doctor.weatherSupports')}</p>}
            {dx.weatherFavourable === false && <p className="text-sm text-muted">{t('doctor.weatherAgainst')}</p>}
          </div>

          <div className="card p-5 space-y-4">
            <h3 className="text-xl font-bold text-forest-900">{t('doctor.treatment')}</h3>
            {!d.curable && <Notice tone="warn">{t('doctor.noCure')}</Notice>}
            <TreatBlock icon={<Zap className="h-5 w-5 text-sun-400" />} title={`1. ${t('doctor.immediate')}`} items={d.immediate.map((a) => t(`actions.${a}`))} />
            {d.biological.length > 0 && (
              <TreatBlock icon={<Sprout className="h-5 w-5 text-leaf-600" />} title={`2. ${t('doctor.biological')}`} items={d.biological} />
            )}
            <TreatBlock icon={<Leaf className="h-5 w-5 text-leaf-600" />} title={`3. ${t('doctor.organic')}`} items={d.organic.map((o) => t(`organic.${o}`))} />
            <div className="space-y-2">
              <p className="flex items-center gap-2 font-semibold"><FlaskConical className="h-5 w-5 text-red-700" />4. {t('doctor.chemical')}</p>
              {d.chemicals.length ? (
                <>
                  <div className="flex flex-wrap gap-2">{d.chemicals.map((c) => <Badge key={c} tone="blue">{t('doctor.activeIngredient')}: {c}</Badge>)}</div>
                  <p className="text-sm rounded-lg bg-red-50 border border-red-100 p-3 text-red-900">{t('doctor.chemicalNote')}</p>
                  <p className="text-sm"><b>{t('doctor.frequency')}:</b> {t('doctor.frequencyText')}</p>
                </>
              ) : <p className="text-sm">{t('doctor.noChemical')}</p>}
            </div>
            <div className="space-y-1">
              <p className="flex items-center gap-2 font-semibold"><ShieldCheck className="h-5 w-5 text-forest-800" />{t('doctor.precautions')}</p>
              <ul className="list-disc pl-6 text-sm space-y-0.5">{['s1', 's2', 's3', 's5'].map((k) => <li key={k}>{t(`guide.safety.${k}`)}</li>)}</ul>
            </div>
            <TreatBlock icon={<ShieldCheck className="h-5 w-5 text-leaf-600" />} title={t('doctor.prevention')} items={d.prevention.map((p) => t(`prevent.${p}`))} />
          </div>

          <div className="card p-5 space-y-3">
            <h3 className="flex items-center gap-2 text-xl font-bold text-forest-900"><CalendarCheck className="h-5 w-5" />{t('doctor.recovery')}</h3>
            <ol className="space-y-2">
              {RECOVERY[d.type].map((r) => (
                <li key={r.action} className="flex gap-3 rounded-xl bg-beige-50 border border-beige-200 p-3">
                  <span className="shrink-0 rounded-lg bg-forest-800 px-2.5 py-1 text-sm font-bold text-white h-fit">{t(`recovery.days.${r.days}`)}</span>
                  <span>{t(`recovery.${r.action}`)}</span>
                </li>
              ))}
            </ol>
          </div>
        </>
      )}

      {(dx.alternatives.length > 0 || (!dx.reliable && top)) && (
        <div className="card p-5 space-y-3">
          <h3 className="text-xl font-bold text-forest-900">{dx.reliable ? t('doctor.alternatives') : t('doctor.possible')}</h3>
          {!dx.reliable && top && <CandidateLine c={top} />}
          {dx.alternatives.map((c) => <CandidateLine key={c.id} c={c} />)}
        </div>
      )}

      {aiAvailable && aiImage && !dx.ai && (
        <div className="card p-5 space-y-3 no-print">
          <Button variant="secondary" onClick={runAi} loading={aiBusy} icon={<Bot className="h-5 w-5" />}>{aiBusy ? t('doctor.aiChecking') : t('doctor.aiSecond')}</Button>
          {aiBusy && <Spinner />}
          {aiError && <Notice tone="error" title={aiError} action={<Button variant="secondary" onClick={runAi}>{t('common.retry')}</Button>} />}
        </div>
      )}
      {dx.ai && <AiCard dx={dx} />}

      <div className="flex flex-wrap gap-2 no-print">
        <Button variant={saved ? 'ghost' : 'primary'} onClick={() => saveReport({ kind: 'diagnosis', refId: dx.id, title: `${cropName} · ${top && dx.reliable ? t(`diseases.${top.id}.name`) : t('dashboard.unreliable')}` })}
          icon={saved ? <BookmarkCheck className="h-5 w-5" /> : <BookmarkPlus className="h-5 w-5" />}>{saved ? t('common.saved') : t('doctor.saveReport')}</Button>
        <Button variant="secondary" onClick={() => window.print()}>{t('common.print')}</Button>
      </div>
      <ExpertBox />
    </div>
  );
}

function TreatBlock({ icon, title, items, note }: { icon: React.ReactNode; title: string; items: string[]; note?: string }) {
  return (
    <div className="space-y-1">
      <p className="flex items-center gap-2 font-semibold">{icon}{title}</p>
      <ul className="list-disc pl-6 space-y-0.5">{items.map((x) => <li key={x}>{x}</li>)}</ul>
      {note && <p className="text-sm text-muted">{note}</p>}
    </div>
  );
}

function AiCard({ dx }: { dx: Diagnosis }) {
  const { t } = useI18n();
  const ai = dx.ai!;
  return (
    <div className="card p-5 space-y-3 border-sky-200">
      <h3 className="flex items-center gap-2 text-xl font-bold text-forest-900"><Bot className="h-5 w-5" />{t('doctor.aiTitle')}</h3>
      {!ai.isPlant ? <Notice tone="warn">{t('doctor.aiNotPlant')}</Notice>
        : !ai.reliable || ai.imageQuality === 'poor' ? <Notice tone="warn" title={t('doctor.unreliableTitle')}>{ai.imageQuality === 'poor' ? t('doctor.aiUnclear') : t('doctor.unreliableText')}{ai.alternatives.length > 0 && <><br /><b>{t('doctor.possible')}:</b> {ai.alternatives.join(', ')}</>}</Notice>
          : (
            <>
              <p className="text-2xl font-bold">{ai.diseaseName} {ai.scientificName && <i className="text-base font-normal text-muted">({ai.scientificName})</i>}</p>
              <p className="text-sm">{ai.plantName} · {t('doctor.confidence')}: {Math.round(Math.min(ai.confidence, 0.9) * 100)}% · {ai.severity}</p>
              <p>{ai.explanation}</p>
              {[['doctor.matchedSigns', ai.symptoms], ['doctor.alternatives', ai.alternatives], ['doctor.immediate', ai.immediateSteps], ['doctor.organic', ai.organicTreatment], ['doctor.chemical', ai.chemicalTreatment], ['doctor.prevention', ai.prevention]]
                .filter(([, v]) => (v as string[]).length)
                .map(([k, v]) => (
                  <div key={k as string}><p className="font-semibold">{t(k as string)}</p><ul className="list-disc pl-6">{(v as string[]).map((x) => <li key={x}>{x}</li>)}</ul></div>
                ))}
            </>
          )}
      <p className="text-sm text-muted">{t('doctor.aiNote')}</p>
    </div>
  );
}
