import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { IndianRupee, Store } from 'lucide-react';
import type { CostBreakdown, CropRecommendation } from '../types';
import { useI18n } from '../i18n';
import { fmtMoney, fmtNum } from '../lib/units';
import { fetchMandi, getCapabilities, type MandiRecord } from '../lib/market';
import { stateByCode } from '../data/states';
import { Badge, Button, Notice, Stat } from './ui';

export const COST_COLORS = ['#1a4d2e', '#2f8a3e', '#6cc06b', '#a7d99b', '#f2b544', '#d99a1e', '#9a6b3f', '#6b4526', '#3b82f6', '#93c5fd', '#64748b', '#c2410c', '#e5d5b5'];

export function Economics({ rec, stateCode, onPrice }: { rec: CropRecommendation; stateCode: string; onPrice: (p: number | undefined) => void }) {
  const { t, lang } = useI18n();
  const e = rec.economics;
  const [priceInput, setPriceInput] = useState(e.price.kind === 'user' ? String(e.price.modal) : '');
  const [mandi, setMandi] = useState<MandiRecord[] | null>(null);
  const [mandiState, setMandiState] = useState<'idle' | 'loading' | 'off' | 'error'>('idle');

  useEffect(() => {
    let alive = true;
    setMandiState('loading');
    getCapabilities().then((c) => {
      if (!alive) return;
      if (!c.mandi) { setMandiState('off'); return; }
      fetchMandi(rec.cropId, stateByCode(stateCode)?.name || '')
        .then((r) => { if (alive) { setMandi(r); setMandiState('idle'); } })
        .catch(() => alive && setMandiState('error'));
    });
    return () => { alive = false; };
  }, [rec.cropId, stateCode]);

  const costRows = (Object.keys(e.costs) as (keyof CostBreakdown)[]).map((k, i) => ({ key: k, name: t(`costs.${k}`), value: e.costs[k], color: COST_COLORS[i] }));
  const scen = (['conservative', 'expected', 'optimistic'] as const).map((k) => ({
    name: t(`econ.${k}`), [t('econ.investment')]: e[k].cost, [t('econ.revenue')]: e[k].revenue, [t('econ.profit')]: e[k].profit,
  }));
  const ex = e.expected;
  const src = t(`market.sources.${e.price.sourceKey}`, { date: e.price.date });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="flex items-center gap-2 text-xl font-bold text-forest-900"><IndianRupee className="h-5 w-5" />{t('econ.title')}</h4>
        <Badge tone="soil">{t('econ.forLand', { area: fmtNum(e.areaAcres, lang, 2) })}</Badge>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat label={t('econ.investment')} value={fmtMoney(e.totalCost, lang)} />
        <Stat label={t('econ.expectedYield')} value={`${fmtNum(ex.yieldQ, lang, 1)} ${t('common.q')}`} sub={`${fmtNum(e.yieldPerAcre, lang, 1)} ${t('common.q')} ${t('common.perAcre')}`} />
        <Stat label={t('econ.price')} value={fmtMoney(e.price.modal, lang)} sub={t('econ.perQuintal')} />
        <Stat label={t('econ.revenue')} value={fmtMoney(ex.revenue, lang)} />
        <Stat label={t('econ.profit')} value={fmtMoney(ex.profit, lang)} tone={ex.profit >= 0 ? 'good' : 'bad'} />
        <Stat label={t('econ.roi')} value={`${fmtNum(ex.roi, lang, 1)}%`} tone={ex.roi >= 0 ? 'good' : 'bad'} />
        <Stat label={t('econ.breakEven')} value={fmtMoney(e.breakEvenPrice, lang)} sub={t('econ.breakEvenHelp')} />
        <Stat label={t('econ.setupLabel')} value={e.irrigationSetupCost > 0 ? fmtMoney(e.irrigationSetupCost, lang) : '-'} sub={t(`irrigationMethods.${e.irrigationMethod}.name`)} />
      </div>

      <div className="rounded-xl border border-beige-200 bg-beige-50 p-4 space-y-3">
        <p className="text-sm"><b>{t('econ.priceSource')}:</b> {src} <Badge tone={e.price.kind === 'indicative' ? 'sun' : 'green'} className="ml-1">{e.price.kind === 'indicative' ? t('common.estimate') : e.price.kind === 'user' ? t('market.sources.user') : `MSP/FRP · ${t('common.estimate')}`}</Badge></p>
        <form className="flex flex-col sm:flex-row gap-2 sm:items-end no-print" onSubmit={(ev) => { ev.preventDefault(); const v = parseFloat(priceInput); onPrice(v > 0 ? v : undefined); }}>
          <label className="flex-1 space-y-1">
            <span className="text-sm font-semibold">{t('econ.yourPrice')}</span>
            <input className="field" inputMode="numeric" value={priceInput} onChange={(ev) => setPriceInput(ev.target.value.replace(/[^\d.]/g, ''))} placeholder={String(e.price.modal)} />
          </label>
          <Button type="submit" variant="secondary">{t('econ.applyPrice')}</Button>
          {e.price.kind === 'user' && <Button type="button" variant="ghost" onClick={() => { setPriceInput(''); onPrice(undefined); }}>{t('econ.resetPrice')}</Button>}
        </form>
        <p className="text-xs text-muted">{t('econ.priceHelp')}</p>
      </div>

      <div className="space-y-2">
        <p className="flex items-center gap-2 font-semibold text-forest-900"><Store className="h-4 w-4" />{t('econ.liveMandi')}</p>
        {mandiState === 'loading' && <p className="text-sm text-muted">{t('common.loading')}</p>}
        {(mandiState === 'off' || mandiState === 'error' || (mandi && mandi.length === 0)) && <Notice tone="info">{t('econ.mandiUnavailable')}</Notice>}
        {mandi && mandi.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-muted border-b border-beige-200">
                {(['market', 'min', 'max', 'modal', 'date'] as const).map((k) => <th key={k} className="py-2 pr-3">{t(`econ.mandiTable.${k}`)}</th>)}
              </tr></thead>
              <tbody>
                {mandi.slice(0, 8).map((m, i) => (
                  <tr key={i} className="border-b border-beige-100">
                    <td className="py-2 pr-3">{m.market}{m.district ? `, ${m.district}` : ''}</td>
                    <td className="py-2 pr-3">{fmtMoney(m.min, lang)}</td><td className="py-2 pr-3">{fmtMoney(m.max, lang)}</td>
                    <td className="py-2 pr-3 font-semibold">{fmtMoney(m.modal, lang)}</td><td className="py-2">{m.date}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="text-xs text-muted mt-1">{t('econ.priceSource')}: {t('market.sources.live', { date: mandi[0].date })}</p>
          </div>
        )}
      </div>

      <div>
        <p className="font-semibold text-forest-900 mb-2">{t('econ.scenarios')}</p>
        <div className="overflow-x-auto mb-3">
          <table className="w-full text-sm">
            <thead><tr className="text-left text-muted border-b border-beige-200">
              <th className="py-2 pr-3"></th>
              <th className="py-2 pr-3">{t('econ.expectedYield')}</th><th className="py-2 pr-3">{t('econ.price')}</th>
              <th className="py-2 pr-3">{t('econ.investment')}</th><th className="py-2 pr-3">{t('econ.revenue')}</th>
              <th className="py-2 pr-3">{t('econ.profit')}</th><th className="py-2">{t('econ.roi')}</th>
            </tr></thead>
            <tbody>
              {(['conservative', 'expected', 'optimistic'] as const).map((k) => (
                <tr key={k} className={`border-b border-beige-100 ${k === 'expected' ? 'font-semibold bg-leaf-50' : ''}`}>
                  <td className="py-2 pr-3">{t(`econ.${k}`)}</td>
                  <td className="py-2 pr-3">{fmtNum(e[k].yieldQ, lang, 1)} {t('common.q')}</td>
                  <td className="py-2 pr-3">{fmtMoney(e[k].price, lang)}</td>
                  <td className="py-2 pr-3">{fmtMoney(e[k].cost, lang)}</td>
                  <td className="py-2 pr-3">{fmtMoney(e[k].revenue, lang)}</td>
                  <td className={`py-2 pr-3 ${e[k].profit < 0 ? 'text-red-700' : 'text-leaf-600'}`}>{fmtMoney(e[k].profit, lang)}</td>
                  <td className="py-2">{fmtNum(e[k].roi, lang, 1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={scen} margin={{ left: 10, right: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ebe1cb" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tickFormatter={(v) => `₹${fmtNum(v / 1000, lang)}k`} tick={{ fontSize: 12 }} width={60} />
              <Tooltip formatter={(v: number) => fmtMoney(v, lang)} />
              <Legend />
              <Bar dataKey={t('econ.investment')} fill="#9a6b3f" radius={[6, 6, 0, 0]} />
              <Bar dataKey={t('econ.revenue')} fill="#6cc06b" radius={[6, 6, 0, 0]} />
              <Bar dataKey={t('econ.profit')} fill="#1a4d2e" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 items-center">
        <div>
          <p className="font-semibold text-forest-900 mb-2">{t('econ.costBreakdown')}</p>
          <table className="w-full text-sm">
            <tbody>
              {costRows.map((r) => (
                <tr key={r.key} className="border-b border-beige-100">
                  <td className="py-1.5 pr-2"><span className="inline-block h-3 w-3 rounded-sm mr-2 align-middle" style={{ background: r.color }} />{r.name}</td>
                  <td className="py-1.5 text-right">{fmtMoney(r.value, lang)}</td>
                </tr>
              ))}
              <tr className="font-bold"><td className="py-2">{t('econ.total')}</td><td className="py-2 text-right">{fmtMoney(e.totalCost, lang)}</td></tr>
            </tbody>
          </table>
        </div>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={costRows.filter((r) => r.value > 0)} dataKey="value" nameKey="name" innerRadius="45%" outerRadius="80%" paddingAngle={1}>
                {costRows.filter((r) => r.value > 0).map((r) => <Cell key={r.key} fill={r.color} />)}
              </Pie>
              <Tooltip formatter={(v: number) => fmtMoney(v, lang)} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-xl bg-beige-50 border border-beige-200 p-4 text-sm space-y-1.5">
        <p className="font-semibold text-forest-900">{t('econ.assumptions')}</p>
        <p className="font-mono text-xs">{t('econ.formula')}</p>
        <ul className="list-disc pl-5 space-y-1">
          {['a1', 'a2', 'a3', 'a4', 'a5', 'a6'].map((k) => <li key={k}>{t(`econ.assume.${k}`)}</li>)}
        </ul>
      </div>
    </div>
  );
}
