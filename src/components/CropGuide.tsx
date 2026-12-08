import type { ReactNode } from 'react';
import { Bug, Droplets, Layers, Package, Scissors, ShieldAlert, Sprout, Wheat } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { CropRecommendation, WeatherData } from '../types';
import { CROPS } from '../data/crops';
import { diseaseById } from '../data/diseases';
import { useI18n } from '../i18n';
import { addDays, fmtDate, fmtMoney, fmtMonth, fmtNum, ACRE_M2 } from '../lib/units';
import { irrigationCount } from '../lib/economics';
import { Badge } from './ui';

function Section({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <section className="card p-5 space-y-3 break-inside-avoid">
      <h4 className="flex items-center gap-2 text-xl font-bold text-forest-900">{icon}{title}</h4>
      {children}
    </section>
  );
}

function List({ items }: { items: ReactNode[] }) {
  return (
    <ul className="space-y-2">
      {items.filter(Boolean).map((it, i) => (
        <li key={i} className="flex gap-2.5"><span className="mt-2.5 h-1.5 w-1.5 rounded-full bg-leaf-500 shrink-0" />{<span>{it}</span>}</li>
      ))}
    </ul>
  );
}

export function CropGuide({ rec, seasonRain, weather }: { rec: CropRecommendation; seasonRain: number | null; weather?: WeatherData | null }) {
  const { t, lang } = useI18n();
  const crop = CROPS[rec.cropId];
  const e = rec.economics;
  const f = e.fertilizer;
  const A = e.areaAcres;
  const soilsBest = (Object.entries(crop.soils) as [string, number][])
    .filter(([, v]) => v >= 0.85).map(([k]) => t(`advisor.soils.${k}`)).join(', ');
  const w = crop.sowWindow[rec.season];
  const seedUnit = crop.seedRate >= 1 ? 'kg' : 'g';
  const seedVal = (kg: number) => (seedUnit === 'kg' ? `${fmtNum(kg, lang, 1)} ${t('common.kg')}` : `${fmtNum(kg * 1000, lang)} g`);
  const population = Math.round(ACRE_M2 / ((crop.rowCm / 100) * (crop.plantCm / 100)));
  const nIrr = irrigationCount(crop, e.irrigationMethod, seasonRain);
  const litres = Math.round(crop.waterNeedMm * ACRE_M2 * A);
  const rain7 = weather ? weather.days.reduce((a, d) => a + d.rain, 0) : null;
  const cereal = crop.family === 'cereal' || crop.family === 'millet';
  const r1 = (n: number) => fmtNum(n, lang, 1);

  const fertRows = f.organic ? [] : [
    { name: 'Urea (46% N)', per: f.ureaPerAcre },
    { name: 'DAP (18-46-0)', per: f.dapPerAcre },
    { name: 'MOP (0-0-60)', per: f.mopPerAcre },
    ...(f.gypsumPerAcre ? [{ name: 'Gypsum', per: f.gypsumPerAcre }] : []),
  ];

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Section icon={<Layers className="h-5 w-5 text-soil-500" />} title={t('guide.sections.soilPrep')}>
        <List items={[
          t('guide.idealSoil', { soils: soilsBest }),
          t('guide.phRange', { min: crop.ph[0], max: crop.ph[1] }),
          t('guide.plough', { n: crop.ploughings }),
          crop.id === 'rice' ? t('guide.puddle') : ['sugarcane', 'potato', 'maize', 'cotton', 'tomato', 'chilli'].includes(crop.id) ? t('guide.ridges') : crop.id === 'onion' ? t('guide.beds') : t('guide.level'),
          t('guide.fymApply', { fym: f.fymPerAcre, total: r1(f.fymPerAcre * A) }),
          t('guide.trichoderma'),
          f.notes.includes('acidic') ? t('guide.lime') : null,
          f.notes.includes('alkaline') ? t('guide.gypsumAlkaline') : null,
        ]} />
      </Section>

      <Section icon={<Sprout className="h-5 w-5 text-leaf-600" />} title={t('guide.sections.seed')}>
        <List items={[
          t('guide.varieties', { list: crop.varieties.join(', ') }),
          t('guide.seedRate', { rate: seedVal(crop.seedRate), total: seedVal(crop.seedRate * A) }),
          t('guide.seedCost', { cost: fmtMoney(e.costs.seed, lang) }),
          crop.sowMethod === 'setts' ? t('guide.seedTreatSetts') : crop.sowMethod === 'tubers' ? t('guide.seedTreatTubers') : t('guide.seedTreatBio'),
          crop.legume ? t('guide.seedTreatRhizo') : null,
          t('guide.seedQuality'),
        ]} />
      </Section>

      <Section icon={<Wheat className="h-5 w-5 text-sun-400" />} title={t('guide.sections.sowing')}>
        <List items={[
          t('guide.method', { method: t(`sowMethods.${crop.sowMethod}`) }),
          crop.nursery ? t('guide.nursery', { days: crop.id === 'rice' ? 25 : crop.id === 'onion' ? 45 : 30 }) : null,
          t('guide.depth', { d: crop.depthCm }),
          t('guide.spacing', { r: crop.rowCm, p: crop.plantCm }),
          crop.sowMethod !== 'setts' ? t('guide.population', { n: fmtNum(population, lang) }) : null,
          w ? t('guide.window', { from: fmtMonth(w[0], lang), to: fmtMonth(w[1], lang) }) : null,
          t('guide.date', { date: fmtDate(rec.sowStart, lang) }),
        ]} />
      </Section>

      <Section icon={<Package className="h-5 w-5 text-forest-700" />} title={t('guide.sections.fertilizer')}>
        <p className="font-medium">{t('guide.npk', { n: f.nPerAcre, p: f.pPerAcre, k: f.kPerAcre })}</p>
        {f.organic ? <p>{t('guide.organicOnly')}</p> : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="text-left text-muted border-b border-beige-200">
                  <th className="py-2 pr-2">{t('guide.product')}</th><th className="py-2 pr-2">{t('guide.perAcre')}</th><th className="py-2">{t('guide.totalLand')}</th>
                </tr></thead>
                <tbody>
                  {fertRows.map((r) => (
                    <tr key={r.name} className="border-b border-beige-100">
                      <td className="py-2 pr-2 font-medium">{r.name}</td>
                      <td className="py-2 pr-2">{r1(r.per)} {t('common.kg')}</td>
                      <td className="py-2 font-semibold">{r1(r.per * A)} {t('common.kg')}</td>
                    </tr>
                  ))}
                  <tr className="border-b border-beige-100">
                    <td className="py-2 pr-2 font-medium">FYM</td><td className="py-2 pr-2">{r1(f.fymPerAcre)} {t('common.tonnes')}</td><td className="py-2 font-semibold">{r1(f.fymPerAcre * A)} {t('common.tonnes')}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="text-sm text-muted">{t('guide.basalNote')}</p>
            <p className="font-semibold text-forest-900 pt-1">{t('guide.scheduleTitle')}</p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="text-left text-muted border-b border-beige-200">
                  <th className="py-2 pr-2">{t('guide.stage')}</th><th className="py-2 pr-2">{t('guide.das')}</th><th className="py-2 pr-2">{t('guide.urea')} / {t('common.perAcre')}</th><th className="py-2">{t('guide.totalLand')}</th>
                </tr></thead>
                <tbody>
                  {f.splits.map((sp) => (
                    <tr key={sp.stage + sp.das} className="border-b border-beige-100">
                      <td className="py-2 pr-2">{t(`stages.${sp.stage}`)}</td><td className="py-2 pr-2">{sp.das}</td>
                      <td className="py-2 pr-2">{r1(sp.ureaKg)} {t('common.kg')}</td><td className="py-2 font-semibold">{r1(sp.ureaKg * A)} {t('common.kg')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
        {f.vermicompostPerAcre > 0 && <p>{t('guide.organicAlt', { v: f.vermicompostPerAcre })}</p>}
        <List items={f.notes.map((n) => t(`guide.fertNotes.${n}`, { gypsum: f.gypsumPerAcre }))} />
      </Section>

      <Section icon={<Droplets className="h-5 w-5 text-sky-600" />} title={t('guide.sections.irrigation')}>
        <p className="font-semibold">{t('guide.irrMethod', { method: t(`irrigationMethods.${e.irrigationMethod}.name`) })}</p>
        <p>{t(`irrigationMethods.${e.irrigationMethod}.why`)}</p>
        <List items={[
          e.irrigationSetupCost > 0 ? t('guide.setupCost', { cost: fmtMoney(e.irrigationSetupCost, lang) }) : t('guide.noSetup'),
          t('guide.waterNeed', { mm: crop.waterNeedMm, litres: fmtNum(litres, lang) }),
          e.irrigationMethod !== 'rainfed' ? t('guide.irrCount', { n: nIrr, a: crop.intervalDays[0], b: crop.intervalDays[1] }) : null,
          t('guide.critical', { stages: crop.criticalStages.map((s) => t(`stages.${s}`)).join(', ') }),
          rain7 !== null ? (rain7 >= 20 ? t('guide.rainSkip', { mm: Math.round(rain7) }) : t('guide.dryWeek')) : null,
        ]} />
        <List items={[
          t('guide.waterTips.mulch'), t('guide.waterTips.morning'),
          crop.id === 'rice' ? t('guide.waterTips.awd') : t('guide.waterTips.alternateFurrow'),
          t('guide.waterTips.checkMoisture'),
        ]} />
      </Section>

      <Section icon={<Bug className="h-5 w-5 text-red-700" />} title={t('guide.sections.pests')}>
        <p>{t('guide.pestsIntro')}</p>
        <div className="flex flex-wrap gap-2">
          {crop.pests.map((p) => {
            const d = diseaseById(p);
            return (
              <Link to={`/doctor?crop=${crop.id}`} key={p}>
                <Badge tone={d?.type === 'pest' ? 'sun' : 'red'}>{t(`diseases.${p}.name`)}</Badge>
              </Link>
            );
          })}
        </div>
        <p className="font-semibold text-forest-900 pt-2">{t('guide.ipmTitle')}</p>
        <List items={['i1', 'i2', 'i3', 'i4', 'i5', 'i6'].map((k) => t(`guide.ipm.${k}`))} />
        <p className="font-semibold text-forest-900 pt-2 flex items-center gap-2"><ShieldAlert className="h-4 w-4" />{t('guide.safetyTitle')}</p>
        <List items={['s1', 's2', 's3', 's4', 's5', 's6'].map((k) => t(`guide.safety.${k}`))} />
      </Section>

      <Section icon={<Scissors className="h-5 w-5 text-soil-700" />} title={t('guide.sections.harvest')}>
        <List items={[
          t(`crops.${crop.id}.harvestSign`),
          t('guide.harvestPeriod', { from: fmtDate(addDays(rec.sowStart, crop.durationDays[0]), lang), to: fmtDate(addDays(rec.sowStart, crop.durationDays[1]), lang) }),
          t(`guide.harvestTech.${crop.family}`),
          t(`guide.postHarvest.${crop.family}`),
          t(`guide.storage.${crop.family}`),
        ]} />
        <p className="font-semibold text-forest-900 pt-1">{t('guide.marketTitle')}</p>
        <List items={['m1', cereal || crop.legume || crop.family === 'oilseed' || crop.id === 'cotton' ? 'm2' : '', 'm3', 'm4'].filter(Boolean).map((k) => t(`guide.market.${k}`))} />
      </Section>
    </div>
  );
}
