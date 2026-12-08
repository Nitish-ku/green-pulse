import { Link } from 'react-router-dom';
import { CalendarDays, FileText, LayoutDashboard, Microscope, Sprout, Trash2 } from 'lucide-react';
import { useI18n } from '../i18n';
import { useStore } from '../state/store';
import { Page } from '../components/Layout';
import { Badge, Button, Notice, Stat } from '../components/ui';
import { WeatherCard } from '../components/WeatherCard';
import { CropImage } from '../components/CropImage';
import { CalendarList } from './Plan';
import { fmtDate, fmtMoney, fmtNum } from '../lib/units';

export default function Dashboard() {
  const { t, lang } = useI18n();
  const { plans, diagnoses, reports, removeReport, clearAll, storageError } = useStore();
  const plan = plans[0];
  const top = plan?.recommendations[0];
  const inp = plan?.input;

  return (
    <Page>
      <header className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-3 text-3xl sm:text-4xl font-extrabold text-forest-900"><LayoutDashboard className="h-9 w-9 text-leaf-600" />{t('dashboard.title')}</h1>
          <p className="mt-2 text-muted">{t('dashboard.intro')}</p>
        </div>
        <Badge>{t('dashboard.language')}: {t(`lang.${lang}`)}</Badge>
      </header>
      {storageError && <div className="mb-4"><Notice tone="warn">{t('errors.storage')}</Notice></div>}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <section className="card p-5 space-y-4">
            <h2 className="flex items-center gap-2 text-xl font-bold text-forest-900"><Sprout className="h-5 w-5" />{t('dashboard.latestPlan')}</h2>
            {!plan || !top ? (
              <div className="space-y-3">
                <p className="text-muted">{t('dashboard.noPlan')}</p>
                <Link to="/advisor" className="inline-flex rounded-xl bg-forest-800 px-5 py-3 font-semibold text-white">{t('dashboard.createPlan')}</Link>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <Stat label={t('dashboard.area')} value={`${fmtNum(plan.areaAcres, lang, 2)} ${t('common.acres')}`} />
                  <Stat label={t('dashboard.soil')} value={t(`advisor.soils.${inp!.soilType}`)} />
                  <Stat label={t('dashboard.water')} value={t(`advisor.water.avail.${inp!.water}`)} />
                  <Stat label={t('dashboard.previousCrop')} value={inp!.prevCrop === 'other' ? inp!.prevCropOther || t('common.other') : inp!.prevCrop === 'none' ? t('common.none') : inp!.prevCrop === 'unknown' ? '-' : t(`crops.${inp!.prevCrop}.name`)} />
                </div>
                <p className="text-sm text-muted">{t('dashboard.location')}: {[inp!.village, inp!.taluk, inp!.district, t(`states.${inp!.state}`)].filter(Boolean).join(', ')} · {t(`advisor.seasons.${plan.season}`)} · {fmtDate(plan.createdAt, lang)}</p>
                <div>
                  <p className="font-semibold text-forest-900 mb-2">{t('dashboard.recommended')}</p>
                  <div className="grid gap-2 sm:grid-cols-5">
                    {plan.recommendations.map((r, i) => (
                      <Link to={`/plan/${plan.id}`} key={r.cropId} className="rounded-xl border border-beige-200 overflow-hidden hover:shadow-md transition bg-white">
                        <CropImage cropId={r.cropId} alt="" className="h-16 w-full" />
                        <div className="p-2">
                          <p className="text-xs text-muted">#{i + 1} · {r.score}/100</p>
                          <p className="text-sm font-semibold leading-tight">{t(`crops.${r.cropId}.name`)}</p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Stat label={`${t('dashboard.investment')} (${t(`crops.${top.cropId}.name`)})`} value={fmtMoney(top.economics.totalCost, lang)} />
                  <Stat label={t('dashboard.profit')} value={fmtMoney(top.economics.expected.profit, lang)} tone={top.economics.expected.profit >= 0 ? 'good' : 'bad'} sub={`${t('econ.roi')} ${fmtNum(top.economics.expected.roi, lang, 1)}%`} />
                </div>
                <Link to={`/plan/${plan.id}`} className="inline-flex font-semibold text-leaf-600 hover:underline">{t('common.open')} →</Link>
              </>
            )}
          </section>

          {top && (
            <section className="card p-5 space-y-3">
              <h2 className="flex items-center gap-2 text-xl font-bold text-forest-900"><CalendarDays className="h-5 w-5" />{t('dashboard.calendar')}</h2>
              <p className="text-sm text-muted">{t('dashboard.calendarFor', { crop: t(`crops.${top.cropId}.name`), date: fmtDate(top.sowStart, lang) })}</p>
              <CalendarList rec={top} />
            </section>
          )}

          <section className="card p-5 space-y-3">
            <h2 className="flex items-center gap-2 text-xl font-bold text-forest-900"><Microscope className="h-5 w-5" />{t('dashboard.diagnoses')}</h2>
            {!diagnoses.length ? (
              <div className="space-y-3"><p className="text-muted">{t('dashboard.noDiagnoses')}</p><Link to="/doctor" className="inline-flex rounded-xl bg-sun-400 px-5 py-3 font-semibold text-forest-950">{t('dashboard.diagnose')}</Link></div>
            ) : (
              <ul className="grid gap-2 sm:grid-cols-2">
                {diagnoses.map((d) => (
                  <li key={d.id}>
                    <Link to={`/diagnosis/${d.id}`} className="flex items-center gap-3 rounded-xl border border-beige-200 p-2 hover:bg-leaf-50">
                      {d.thumb ? <img src={d.thumb} alt="" className="h-14 w-14 rounded-lg object-cover" /> : <div className="h-14 w-14 rounded-lg bg-beige-100" />}
                      <div className="min-w-0">
                        <p className="font-semibold truncate">{d.reliable && d.top ? t(`diseases.${d.top.id}.name`) : t('dashboard.unreliable')}</p>
                        <p className="text-sm text-muted">{t(`crops.${d.cropId}.name`)} · {fmtDate(d.createdAt, lang)}</p>
                        {d.top && <p className="text-xs text-muted">{t('doctor.confidence')}: {Math.round(d.top.confidence * 100)}%</p>}
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="space-y-6">
          <WeatherCard place={plan?.place ?? null} />
          <section className="card p-5 space-y-3">
            <h2 className="flex items-center gap-2 text-xl font-bold text-forest-900"><FileText className="h-5 w-5" />{t('dashboard.reports')}</h2>
            {!reports.length ? <p className="text-muted">{t('dashboard.noReports')}</p> : (
              <ul className="space-y-2">
                {reports.map((r) => (
                  <li key={r.id} className="flex items-center gap-2 rounded-xl border border-beige-200 p-2.5">
                    <Link to={r.kind === 'plan' ? `/plan/${r.refId}` : `/diagnosis/${r.refId}`} className="flex-1 min-w-0 hover:underline">
                      <p className="font-semibold truncate">{r.title}</p>
                      <p className="text-xs text-muted">{r.kind === 'plan' ? t('nav.advisor') : t('nav.doctor')} · {fmtDate(r.createdAt, lang)}</p>
                    </Link>
                    <button onClick={() => removeReport(r.id)} className="rounded-lg p-2 text-red-700 hover:bg-red-50" aria-label={t('common.delete')}><Trash2 className="h-4 w-4" /></button>
                  </li>
                ))}
              </ul>
            )}
          </section>
          {plans.length > 1 && (
            <section className="card p-5 space-y-2">
              <h2 className="text-lg font-bold text-forest-900">{t('dashboard.plans')}</h2>
              <ul className="space-y-1">
                {plans.map((p) => (
                  <li key={p.id}><Link to={`/plan/${p.id}`} className="block rounded-lg px-2 py-1.5 hover:bg-leaf-50 text-sm">
                    {fmtDate(p.createdAt, lang)} · {p.recommendations[0] ? t(`crops.${p.recommendations[0].cropId}.name`) : '-'} · {p.input.district}
                  </Link></li>
                ))}
              </ul>
            </section>
          )}
          <div className="space-y-2">
            <p className="text-xs text-muted">{t('dashboard.storageNote')}</p>
            <Button variant="danger" onClick={() => { if (window.confirm(t('common.confirmClear'))) clearAll(); }} icon={<Trash2 className="h-4 w-4" />}>{t('common.clearAll')}</Button>
          </div>
        </aside>
      </div>
    </Page>
  );
}
