import { useMemo, useState } from 'react';
import { ArrowLeft, BookOpen, CalendarRange, Droplets, Bug, FlaskConical, Landmark, Leaf, Recycle, RefreshCcw, ShieldPlus, Sprout } from 'lucide-react';
import { useI18n } from '../i18n';
import { Page } from '../components/Layout';
import { SelectInput, Tabs, TextInput } from '../components/ui';
import { CropGuide } from '../components/CropGuide';
import { CropImage } from '../components/CropImage';
import { CROP_IDS, CROPS } from '../data/crops';
import type { AdvisorInput, CropId, CropRecommendation, Season } from '../types';
import { EMPTY_INPUT } from '../state/store';
import { autoSeason, nextSowDate } from '../lib/advisor';
import { computeEconomics } from '../lib/economics';
import { fmtMonth } from '../lib/units';

const TOPICS = [
  { id: 'soil', icon: Sprout }, { id: 'fertilizer', icon: FlaskConical }, { id: 'irrigation', icon: Droplets },
  { id: 'organic', icon: Leaf }, { id: 'rotation', icon: RefreshCcw }, { id: 'pests', icon: Bug },
  { id: 'disease', icon: ShieldPlus }, { id: 'sustainable', icon: Recycle }, { id: 'schemes', icon: Landmark },
] as const;

type Article = { title: string; summary: string; sections: { h: string; points: string[] }[] };

function Topics() {
  const { t, get } = useI18n();
  const [open, setOpen] = useState<string | null>(null);
  if (open) {
    const a = get<Article>(`articles.${open}`);
    return (
      <article className="card p-6 sm:p-8 space-y-5 fade-up">
        <button onClick={() => setOpen(null)} className="inline-flex items-center gap-1 font-semibold text-forest-800 hover:underline"><ArrowLeft className="h-4 w-4" />{t('guidePage.backToTopics')}</button>
        <h2 className="text-3xl font-bold text-forest-900">{a.title}</h2>
        <p className="text-lg text-muted">{a.summary}</p>
        {a.sections.map((s) => (
          <section key={s.h}>
            <h3 className="text-xl font-bold text-forest-900 mb-2">{s.h}</h3>
            <ul className="space-y-2">{s.points.map((p) => <li key={p} className="flex gap-2.5"><span className="mt-2.5 h-1.5 w-1.5 rounded-full bg-leaf-500 shrink-0" />{p}</li>)}</ul>
          </section>
        ))}
      </article>
    );
  }
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {TOPICS.map(({ id, icon: Icon }) => {
        const a = get<Article>(`articles.${id}`);
        return (
          <button key={id} onClick={() => setOpen(id)} className="card p-5 text-left hover:shadow-lg hover:-translate-y-0.5 transition">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-leaf-100 text-forest-800"><Icon className="h-5 w-5" /></span>
            <h3 className="mt-3 text-xl font-bold text-forest-900">{a.title}</h3>
            <p className="mt-1 text-muted text-[0.95rem]">{a.summary}</p>
            <span className="mt-3 inline-block font-semibold text-leaf-600">{t('guidePage.readMore')} →</span>
          </button>
        );
      })}
    </div>
  );
}

function CropGuides() {
  const { t } = useI18n();
  const [crop, setCrop] = useState<CropId>('ragi');
  const [area, setArea] = useState('1');
  const c = CROPS[crop];
  const season: Season = c.seasons.includes(autoSeason()) ? autoSeason() : c.seasons[0];
  const rec = useMemo<CropRecommendation>(() => {
    const input: AdvisorInput = { ...EMPTY_INPUT, area, system: c.bestIrrigation[0] === 'drip' ? 'drip' : 'flood', water: 'moderate' };
    const acres = Math.max(0.1, parseFloat(area) || 1);
    return {
      cropId: crop, score: 0, season, sowStart: nextSowDate(c, season), estimated: true, reasons: [],
      factors: { season: 1, climate: 1, water: 1, soil: 1, ph: 1, rotation: 1, region: 1, budget: 1, duration: 1, profit: 1, objective: 1 },
      economics: computeEconomics(crop, input, acres, 1, season, null),
    };
  }, [crop, area, c, season]);
  return (
    <div className="space-y-5">
      <div className="card p-5 grid gap-4 sm:grid-cols-[auto_1fr_1fr] items-end">
        <CropImage cropId={crop} alt={t(`crops.${crop}.name`)} className="hidden sm:block h-20 w-28 rounded-xl" />
        <SelectInput label={t('guidePage.chooseCrop')} value={crop} onChange={(e) => setCrop(e.target.value as CropId)}
          options={CROP_IDS.map((id) => ({ value: id, label: t(`crops.${id}.name`) }))} />
        <TextInput label={t('guidePage.area')} inputMode="decimal" value={area} onChange={(e) => setArea(e.target.value.replace(/[^\d.]/g, ''))} />
      </div>
      <p className="text-muted">{t(`crops.${crop}.about`)}</p>
      <CropGuide rec={rec} seasonRain={null} />
    </div>
  );
}

function SeasonCalendar() {
  const { t, lang } = useI18n();
  const months = Array.from({ length: 12 }, (_, i) => i + 1);
  const inW = (m: number, w?: [number, number]) => !!w && (w[0] <= w[1] ? m >= w[0] && m <= w[1] : m >= w[0] || m <= w[1]);
  const color = { kharif: 'bg-leaf-500', rabi: 'bg-sky-500', zaid: 'bg-sun-400' } as const;
  return (
    <div className="card p-5 space-y-4">
      <p className="text-muted">{t('guidePage.calendarIntro')}</p>
      <div className="flex flex-wrap gap-4 text-sm">
        {(['kharif', 'rabi', 'zaid'] as const).map((s) => <span key={s} className="flex items-center gap-2"><span className={`h-3 w-6 rounded ${color[s]}`} />{t(`advisor.seasons.${s}`)}</span>)}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead>
            <tr>
              <th className="text-left py-2 pr-2">{t('results.crop')}</th>
              {months.map((m) => <th key={m} className="py-2 px-0.5 font-medium text-muted">{fmtMonth(m, lang).slice(0, 3)}</th>)}
              <th className="py-2 pl-2 text-left">{t('guidePage.durationCol')}</th>
            </tr>
          </thead>
          <tbody>
            {CROP_IDS.map((id) => {
              const c = CROPS[id];
              return (
                <tr key={id} className="border-t border-beige-100">
                  <td className="py-2 pr-2 font-semibold whitespace-nowrap">{t(`crops.${id}.name`)}</td>
                  {months.map((m) => (
                    <td key={m} className="px-0.5 py-2">
                      <div className="flex flex-col gap-0.5">
                        {(['kharif', 'rabi', 'zaid'] as const).map((s) => inW(m, c.sowWindow[s]) && <span key={s} className={`h-2.5 rounded ${color[s]}`} title={t(`advisor.seasons.${s}`)} />)}
                      </div>
                    </td>
                  ))}
                  <td className="py-2 pl-2 whitespace-nowrap">{c.durationDays[0]}-{c.durationDays[1]} {t('common.days')}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function Guide() {
  const { t } = useI18n();
  const [tab, setTab] = useState<'topics' | 'crops' | 'calendar'>('topics');
  return (
    <Page>
      <header className="mb-6">
        <h1 className="flex items-center gap-3 text-3xl sm:text-4xl font-extrabold text-forest-900"><BookOpen className="h-9 w-9 text-leaf-600" />{t('guidePage.title')}</h1>
        <p className="mt-2 text-muted">{t('guidePage.intro')}</p>
      </header>
      <div className="mb-6">
        <Tabs value={tab} onChange={setTab} tabs={[
          { id: 'topics', label: t('guidePage.tabs.topics'), icon: <BookOpen className="h-4 w-4" /> },
          { id: 'crops', label: t('guidePage.tabs.crops'), icon: <Sprout className="h-4 w-4" /> },
          { id: 'calendar', label: t('guidePage.tabs.calendar'), icon: <CalendarRange className="h-4 w-4" /> },
        ]} />
      </div>
      {tab === 'topics' && <Topics />}
      {tab === 'crops' && <CropGuides />}
      {tab === 'calendar' && <SeasonCalendar />}
    </Page>
  );
}
