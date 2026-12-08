import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import {
  Award, BookmarkCheck, BookmarkPlus, CalendarDays, ChevronDown, ChevronUp, CloudRain, Droplets, IndianRupee, MapPin, Printer, Sprout, ThumbsDown, ThumbsUp, Timer, Trophy,
} from 'lucide-react';
import type { CropId, CropRecommendation } from '../types';
import { useI18n } from '../i18n';
import { useStore } from '../state/store';
import { Page } from '../components/Layout';
import { Badge, Button, Notice, ScoreRing, Tabs } from '../components/ui';
import { CropImage } from '../components/CropImage';
import { CropGuide } from '../components/CropGuide';
import { Economics } from '../components/Economics';
import { WeatherCard, useWeather } from '../components/WeatherCard';
import { CROPS } from '../data/crops';
import { repricePlan, seasonStats } from '../lib/advisor';
import { addDays, fmtDate, fmtMoney, fmtMonth, fmtNum } from '../lib/units';
import { buildCalendar } from '../lib/calendar';

type BadgeKey = 'mostProfitable' | 'lowestInvestment' | 'highestYield' | 'waterEfficient' | 'shortest' | 'bestOverall';

function computeBadges(recs: CropRecommendation[]): Record<BadgeKey, CropId> {
  const by = (f: (r: CropRecommendation) => number, max = true) =>
    recs.reduce((best, r) => ((max ? f(r) > f(best) : f(r) < f(best)) ? r : best), recs[0]).cropId;
  const waterRank = { low: 0, moderate: 1, high: 2 };
  return {
    bestOverall: recs[0].cropId,
    mostProfitable: by((r) => r.economics.expected.profit),
    lowestInvestment: by((r) => r.economics.totalCost, false),
    // yield potential = how close this crop gets to its own best-practice yield on this farm
    highestYield: by((r) => r.economics.yieldPerAcre / CROPS[r.cropId].yieldQ[2]),
    waterEfficient: by((r) => waterRank[CROPS[r.cropId].waterClass] * 10000 + CROPS[r.cropId].waterNeedMm, false),
    shortest: by((r) => CROPS[r.cropId].durationDays[0], false),
  };
}

export function CalendarList({ rec }: { rec: CropRecommendation }) {
  const { t, lang } = useI18n();
  const events = buildCalendar(rec);
  const dot = { prep: 'bg-soil-500', sow: 'bg-leaf-500', fert: 'bg-forest-800', irr: 'bg-sky-500', care: 'bg-gray-400', harvest: 'bg-sun-400' };
  return (
    <ol className="relative border-l-2 border-beige-200 ml-2 space-y-3">
      {events.map((ev, i) => (
        <li key={i} className="ml-5">
          <span className={`absolute -left-[7px] mt-1.5 h-3 w-3 rounded-full ${dot[ev.kind]}`} />
          <p className="text-sm text-muted">{fmtDate(ev.date, lang)}</p>
          <p className="font-medium">{t(`calendar.${ev.key}`, ev.vars)}</p>
        </li>
      ))}
    </ol>
  );
}

function CropCard({ rec, rank, badges, open, onToggle, plan }: {
  rec: CropRecommendation; rank: number; badges: BadgeKey[]; open: boolean; onToggle: () => void; plan: ReturnType<typeof usePlan>;
}) {
  const { t, lang } = useI18n();
  const crop = CROPS[rec.cropId];
  const e = rec.economics;
  const [tab, setTab] = useState<'guide' | 'economics' | 'calendar'>('guide');
  const w = crop.sowWindow[rec.season];
  const soilFit = plan!.input.soilType === 'unknown' ? 'unknown' : rec.factors.soil >= 0.85 ? 'good' : rec.factors.soil >= 0.55 ? 'ok' : 'poor';
  const good = rec.reasons.filter((r) => r.positive);
  const bad = rec.reasons.filter((r) => !r.positive);
  return (
    <article className={`card overflow-hidden ${rank === 1 ? 'ring-2 ring-leaf-500' : ''}`}>
      <div className="grid md:grid-cols-[220px_1fr]">
        <div className="relative">
          <CropImage cropId={rec.cropId} alt={t(`crops.${rec.cropId}.name`)} className="h-48 md:h-full w-full" />
          <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-sm font-bold text-forest-900 shadow">{t('results.rank', { n: rank })}</span>
        </div>
        <div className="p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-2xl font-bold text-forest-900">{t(`crops.${rec.cropId}.name`)}</h3>
              <p className="text-sm text-muted"><i>{crop.scientific}</i> · {t(`families.${crop.family}`)}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {badges.map((b) => <Badge key={b} tone={b === 'bestOverall' ? 'green' : 'sun'}><Award className="h-3.5 w-3.5" />{t(`results.badges.${b}`)}</Badge>)}
                {rec.estimated && <Badge tone="gray">{t('results.estimatedTag')}</Badge>}
              </div>
            </div>
            <div className="text-center">
              <ScoreRing score={rec.score} />
              <p className="text-xs text-muted mt-1">{t('results.score')}</p>
            </div>
          </div>
          <p className="text-muted">{t(`crops.${rec.cropId}.about`)}</p>

          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
            <div><dt className="text-muted flex items-center gap-1"><Timer className="h-4 w-4" />{t('results.duration')}</dt><dd className="font-semibold">{crop.durationDays[0]}-{crop.durationDays[1]} {t('common.days')}</dd></div>
            <div><dt className="text-muted flex items-center gap-1"><CalendarDays className="h-4 w-4" />{t('results.sowing')}</dt><dd className="font-semibold">{w ? `${fmtMonth(w[0], lang)} - ${fmtMonth(w[1], lang)}` : '-'}</dd></div>
            <div><dt className="text-muted flex items-center gap-1"><Sprout className="h-4 w-4" />{t('results.harvest')}</dt><dd className="font-semibold">{fmtDate(addDays(rec.sowStart, crop.durationDays[0]), lang)}</dd></div>
            <div><dt className="text-muted flex items-center gap-1"><Droplets className="h-4 w-4" />{t('results.water')}</dt><dd className="font-semibold">{t(`results.waterClass.${crop.waterClass}`)} · {crop.waterNeedMm} mm</dd></div>
            <div><dt className="text-muted">{t('results.yield')}</dt><dd className="font-semibold">{fmtNum(e.expectedYieldQ, lang, 1)} {t('common.q')} <span className="font-normal text-muted">({fmtNum(e.yieldPerAcre, lang, 1)} {t('common.q')} {t('common.perAcre')})</span></dd></div>
            <div><dt className="text-muted">{t('results.soilFit')}</dt><dd className="font-semibold">{t(`results.soilFitLevel.${soilFit}`)}</dd></div>
            <div><dt className="text-muted">{t('results.investment')}</dt><dd className="font-semibold">{fmtMoney(e.totalCost, lang)}</dd></div>
            <div><dt className="text-muted flex items-center gap-1"><IndianRupee className="h-4 w-4" />{t('results.profit')}</dt><dd className={`font-bold ${e.expected.profit >= 0 ? 'text-leaf-600' : 'text-red-700'}`}>{fmtMoney(e.expected.profit, lang)} <span className="font-normal text-muted">({fmtNum(e.expected.roi, lang, 0)}%)</span></dd></div>
          </dl>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="font-semibold text-forest-900 mb-1.5">{t('results.reasons')}</p>
              <ul className="space-y-1.5 text-sm">
                {good.slice(0, 5).map((r, i) => <li key={i} className="flex gap-2"><ThumbsUp className="h-4 w-4 mt-0.5 text-leaf-600 shrink-0" />{t(`reasons.${r.key}`, r.vars)}</li>)}
                {bad.slice(0, 3).map((r, i) => <li key={`b${i}`} className="flex gap-2"><ThumbsDown className="h-4 w-4 mt-0.5 text-red-700 shrink-0" />{t(`reasons.${r.key}`, r.vars)}</li>)}
              </ul>
            </div>
            <div className="space-y-3 text-sm">
              <div>
                <p className="font-semibold text-forest-900 mb-1">{t('results.advantages')}</p>
                <ul className="list-disc pl-5 space-y-0.5">{crop.adv.map((a) => <li key={a}>{t(`adv.${a}`)}</li>)}</ul>
              </div>
              <div>
                <p className="font-semibold text-forest-900 mb-1">{t('results.disadvantages')}</p>
                <ul className="list-disc pl-5 space-y-0.5">{crop.disadv.map((a) => <li key={a}>{t(`disadv.${a}`)}</li>)}</ul>
              </div>
            </div>
          </div>
          <Button variant={open ? 'ghost' : 'secondary'} onClick={onToggle} className="no-print" aria-expanded={open}>
            {open ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}{open ? t('results.hideDetails') : t('results.viewDetails')}
          </Button>
        </div>
      </div>
      {open && (
        <div className="border-t border-beige-200 bg-beige-50 p-4 sm:p-6 space-y-5">
          <Tabs value={tab} onChange={setTab} tabs={[
            { id: 'guide', label: t('results.tabs.guide') }, { id: 'economics', label: t('results.tabs.economics') }, { id: 'calendar', label: t('results.tabs.calendar') },
          ]} />
          {tab === 'guide' && <CropGuide rec={rec} seasonRain={plan!.seasonRain} weather={plan!.weather} />}
          {tab === 'economics' && <div className="card p-5"><Economics rec={rec} stateCode={plan!.input.state} onPrice={(p) => plan!.reprice(rec.cropId, p)} /></div>}
          {tab === 'calendar' && <div className="card p-5"><CalendarList rec={rec} /></div>}
        </div>
      )}
    </article>
  );
}

function usePlan(id: string | undefined) {
  const { plans, updatePlan } = useStore();
  const plan = plans.find((p) => p.id === id);
  const { data: weather } = useWeather(plan?.place ?? null);
  if (!plan) return null;
  return {
    ...plan,
    weather,
    seasonRain: seasonStats(plan.climate, plan.season).rain,
    reprice: (crop: CropId, price: number | undefined) => updatePlan(repricePlan(plan, crop, price)),
  };
}

export default function Plan() {
  const { id } = useParams();
  const { t, lang } = useI18n();
  const plan = usePlan(id);
  const { saveReport, isSaved } = useStore();
  const [openCrop, setOpenCrop] = useState<CropId | null>(null);
  const badges = useMemo(() => (plan ? computeBadges(plan.recommendations) : null), [plan]);

  if (!plan || !badges) {
    return (
      <Page narrow>
        <Notice tone="warn" title={t('results.notFound')} action={<Link to="/advisor" className="font-semibold underline">{t('nav.advisor')}</Link>} />
      </Page>
    );
  }
  const recs = plan.recommendations;
  const best = recs[0];
  const placeName = [...new Set((plan.place ? [plan.place.name, plan.place.admin2, t(`states.${plan.input.state}`)] : [plan.input.village, plan.input.taluk, plan.input.district, t(`states.${plan.input.state}`)]).map((x) => (x || '').trim()).filter(Boolean))].join(', ');
  const saved = isSaved(plan.id);
  const badgeFor = (c: CropId) => (Object.keys(badges) as BadgeKey[]).filter((b) => badges[b] === c);
  const chartData = recs.map((r) => ({
    name: t(`crops.${r.cropId}.name`).split(' (')[0],
    [t('results.cost')]: r.economics.totalCost,
    [t('results.revenue')]: r.economics.expected.revenue,
    [t('results.netProfit')]: r.economics.expected.profit,
  }));

  return (
    <Page>
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-forest-900">{t('results.title')}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-muted">
            <span className="flex items-center gap-1"><MapPin className="h-4 w-4" />{t('results.for', { area: fmtNum(plan.areaAcres, lang, 2), place: placeName })}</span>
            <span>{t('results.season', { season: t(`advisor.seasons.${plan.season}`) })} {plan.seasonAuto && t('results.seasonAuto')}</span>
            <span>{t('results.generatedOn', { date: fmtDate(plan.createdAt, lang) })}</span>
          </p>
          <p className="mt-1 text-sm text-muted">
            {plan.climate?.source === 'open-meteo-archive' ? t('results.climateSource.live', { year: plan.climate.year }) : t('results.climateSource.baseline')}
            {plan.weatherSummary && <> · <CloudRain className="inline h-4 w-4" /> {t('results.rain7')}: {plan.weatherSummary.rain7} mm</>}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 no-print">
          <Button variant={saved ? 'ghost' : 'primary'} onClick={() => saveReport({ kind: 'plan', refId: plan.id, title: `${t(`crops.${best.cropId}.name`)} · ${placeName}` })} icon={saved ? <BookmarkCheck className="h-5 w-5" /> : <BookmarkPlus className="h-5 w-5" />}>
            {saved ? t('common.saved') : t('results.savePlan')}
          </Button>
          <Button variant="secondary" onClick={() => window.print()} icon={<Printer className="h-5 w-5" />}>{t('common.print')}</Button>
          <Link to="/advisor" className="inline-flex items-center rounded-xl px-5 py-3 font-semibold text-forest-800 hover:bg-leaf-50">{t('results.newPlan')}</Link>
        </div>
      </header>

      {plan.missingData.length > 0 && (
        <div className="mb-6">
          <Notice tone="warn" title={t('advisor.missing.title')}>
            <ul className="list-disc pl-5 space-y-0.5">{plan.missingData.map((m) => <li key={m}>{t(`advisor.missing.${m}`)}</li>)}</ul>
          </Notice>
        </div>
      )}

      <section className="card p-6 sm:p-8 mb-8 bg-gradient-to-br from-white to-leaf-50">
        <div className="flex flex-col md:flex-row gap-6 items-start">
          <CropImage cropId={best.cropId} alt={t(`crops.${best.cropId}.name`)} className="h-40 w-full md:w-56 rounded-2xl" />
          <div className="flex-1 space-y-3">
            <p className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-leaf-600"><Trophy className="h-5 w-5" />{t('results.best')}</p>
            <h2 className="text-3xl font-extrabold text-forest-900">{t(`crops.${best.cropId}.name`)}</h2>
            <p className="font-semibold">{t('results.whyBest', { crop: t(`crops.${best.cropId}.name`) })}</p>
            <ul className="space-y-1.5">
              {best.reasons.filter((r) => r.positive).slice(0, 6).map((r, i) => (
                <li key={i} className="flex gap-2"><ThumbsUp className="h-4 w-4 mt-1 text-leaf-600 shrink-0" />{t(`reasons.${r.key}`, r.vars)}</li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-3 pt-1 text-sm">
              <Badge>{t('results.score')}: {best.score}/100</Badge>
              <Badge tone="soil">{t('results.investment')}: {fmtMoney(best.economics.totalCost, lang)}</Badge>
              <Badge tone={best.economics.expected.profit >= 0 ? 'green' : 'red'}>{t('results.profit')}: {fmtMoney(best.economics.expected.profit, lang)}</Badge>
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-8 xl:grid-cols-[1fr_340px]">
        <div className="space-y-5 min-w-0">
          <h2 className="text-2xl font-bold text-forest-900">{t('results.top5')}</h2>
          {recs.map((r, i) => (
            <CropCard key={r.cropId} rec={r} rank={i + 1} badges={badgeFor(r.cropId)} plan={plan}
              open={openCrop === r.cropId} onToggle={() => setOpenCrop(openCrop === r.cropId ? null : r.cropId)} />
          ))}
        </div>
        <aside className="space-y-5">
          <WeatherCard place={plan.place} />
        </aside>
      </div>

      <section className="mt-10 card p-5 sm:p-6 space-y-4">
        <h2 className="text-2xl font-bold text-forest-900">{t('results.compareTitle')}</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead><tr className="text-left text-muted border-b border-beige-200">
              <th className="py-2 pr-3">{t('results.crop')}</th><th className="py-2 pr-3">{t('results.score')}</th><th className="py-2 pr-3">{t('results.duration')}</th>
              <th className="py-2 pr-3">{t('results.water')}</th><th className="py-2 pr-3">{t('results.yield')}</th><th className="py-2 pr-3">{t('results.cost')}</th>
              <th className="py-2 pr-3">{t('results.revenue')}</th><th className="py-2 pr-3">{t('results.netProfit')}</th><th className="py-2">{t('results.roi')}</th>
            </tr></thead>
            <tbody>
              {recs.map((r) => {
                const c = CROPS[r.cropId];
                return (
                  <tr key={r.cropId} className="border-b border-beige-100 align-top">
                    <td className="py-2.5 pr-3">
                      <p className="font-semibold">{t(`crops.${r.cropId}.name`)}</p>
                      <div className="flex flex-wrap gap-1 mt-1">{badgeFor(r.cropId).map((b) => <Badge key={b} tone="sun" className="text-xs">{t(`results.badges.${b}`)}</Badge>)}</div>
                    </td>
                    <td className="py-2.5 pr-3 font-bold">{r.score}</td>
                    <td className="py-2.5 pr-3">{c.durationDays[0]}-{c.durationDays[1]}</td>
                    <td className="py-2.5 pr-3">{t(`results.waterClass.${c.waterClass}`)}</td>
                    <td className="py-2.5 pr-3">{fmtNum(r.economics.expectedYieldQ, lang, 1)} {t('common.q')}</td>
                    <td className="py-2.5 pr-3">{fmtMoney(r.economics.totalCost, lang)}</td>
                    <td className="py-2.5 pr-3">{fmtMoney(r.economics.expected.revenue, lang)}</td>
                    <td className={`py-2.5 pr-3 font-semibold ${r.economics.expected.profit < 0 ? 'text-red-700' : 'text-leaf-600'}`}>{fmtMoney(r.economics.expected.profit, lang)}</td>
                    <td className="py-2.5">{fmtNum(r.economics.expected.roi, lang, 1)}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ left: 10, right: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ebe1cb" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} interval={0} />
              <YAxis tickFormatter={(v) => `₹${fmtNum(v / 1000, lang)}k`} tick={{ fontSize: 12 }} width={60} />
              <Tooltip formatter={(v: number) => fmtMoney(v, lang)} />
              <Legend />
              <Bar dataKey={t('results.cost')} fill="#9a6b3f" radius={[6, 6, 0, 0]} />
              <Bar dataKey={t('results.revenue')} fill="#6cc06b" radius={[6, 6, 0, 0]} />
              <Bar dataKey={t('results.netProfit')} fill="#1a4d2e" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <p className="mt-6 text-sm text-muted">{t('results.disclaimer')}</p>
    </Page>
  );
}
