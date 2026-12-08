import { Link } from 'react-router-dom';
import { BookOpen, Calculator, CheckCircle2, CloudSun, LayoutDashboard, Leaf, ScanLine, Sprout, Stethoscope } from 'lucide-react';
import { useI18n } from '../i18n';
import { HeroArt } from '../components/HeroArt';
import { CROP_IDS } from '../data/crops';
import { DISEASES } from '../data/diseases';
import { CropImage } from '../components/CropImage';

export default function Home() {
  const { t } = useI18n();
  const features = [
    { icon: Sprout, t: 'home.f1t', d: 'home.f1d', to: '/advisor' },
    { icon: Stethoscope, t: 'home.f2t', d: 'home.f2d', to: '/doctor' },
    { icon: Calculator, t: 'home.f3t', d: 'home.f3d', to: '/advisor' },
    { icon: CloudSun, t: 'home.f4t', d: 'home.f4d', to: '/dashboard' },
    { icon: BookOpen, t: 'home.f5t', d: 'home.f5d', to: '/guide' },
    { icon: LayoutDashboard, t: 'home.f6t', d: 'home.f6d', to: '/dashboard' },
  ];
  return (
    <main id="main">
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-10 sm:py-16 lg:grid-cols-2">
          <div className="space-y-6 fade-up">
            <span className="inline-flex items-center gap-2 rounded-full bg-leaf-100 px-3 py-1 text-sm font-semibold text-forest-800">
              <Leaf className="h-4 w-4" /> {t('brand.tagline')}
            </span>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-forest-900">{t('home.headline')}</h1>
            <p className="text-lg sm:text-xl text-muted max-w-xl">{t('home.sub')}</p>
            <div className="flex flex-col sm:flex-row gap-3">
              <Link to="/advisor" className="inline-flex items-center justify-center gap-2 rounded-xl bg-forest-800 px-6 py-4 text-lg font-bold text-white shadow-lg shadow-forest-800/20 hover:bg-forest-700 transition">
                <Sprout className="h-5 w-5" /> {t('home.ctaCrop')}
              </Link>
              <Link to="/doctor" className="inline-flex items-center justify-center gap-2 rounded-xl bg-sun-400 px-6 py-4 text-lg font-bold text-forest-950 shadow-lg shadow-sun-400/30 hover:brightness-105 transition">
                <ScanLine className="h-5 w-5" /> {t('home.ctaDoctor')}
              </Link>
            </div>
            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4">
              {[
                [String(CROP_IDS.length), 'home.stat1'], [String(DISEASES.length), 'home.stat2'], ['3', 'home.stat3'], ['7', 'home.stat4'],
              ].map(([n, k]) => (
                <div key={k} className="rounded-xl bg-white/70 border border-beige-200 p-3">
                  <dt className="sr-only">{t(k)}</dt>
                  <dd className="text-2xl font-extrabold text-forest-800">{n}</dd>
                  <dd className="text-sm text-muted leading-snug">{t(k)}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="relative">
            <HeroArt />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4">
        <div className="flex gap-3 overflow-x-auto pb-2 [scrollbar-width:thin]">
          {CROP_IDS.slice(0, 10).map((id) => (
            <div key={id} className="shrink-0 w-32 card overflow-hidden">
              <CropImage cropId={id} alt={t(`crops.${id}.name`)} className="h-20 w-full" />
              <p className="px-2 py-1.5 text-sm font-semibold text-forest-900 truncate">{t(`crops.${id}.name`)}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14">
        <h2 className="text-3xl font-bold text-forest-900 mb-6">{t('home.featuresTitle')}</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <Link key={f.t} to={f.to} className="card p-6 hover:-translate-y-0.5 hover:shadow-lg transition group">
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-leaf-100 text-forest-800 group-hover:bg-forest-800 group-hover:text-white transition">
                <f.icon className="h-6 w-6" />
              </span>
              <h3 className="mt-4 text-xl font-bold text-forest-900">{t(f.t)}</h3>
              <p className="mt-1 text-muted">{t(f.d)}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="bg-beige-100 py-14">
        <div className="mx-auto max-w-7xl px-4">
          <h2 className="text-3xl font-bold text-forest-900 mb-8">{t('home.howTitle')}</h2>
          <ol className="grid gap-4 md:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <li key={n} className="card p-6">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-forest-800 text-lg font-bold text-white">{n}</span>
                <h3 className="mt-3 text-xl font-bold text-forest-900">{t(`home.how${n}t`)}</h3>
                <p className="mt-1 text-muted">{t(`home.how${n}d`)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14">
        <div className="rounded-3xl bg-forest-900 p-8 sm:p-12 text-white grid gap-8 lg:grid-cols-2 items-center">
          <div>
            <h2 className="text-3xl font-bold">{t('home.honestTitle')}</h2>
            <ul className="mt-5 space-y-3">
              {[1, 2, 3, 4].map((n) => (
                <li key={n} className="flex gap-3"><CheckCircle2 className="h-6 w-6 text-leaf-400 shrink-0" />{t(`home.honest${n}`)}</li>
              ))}
            </ul>
          </div>
          <div className="space-y-4 text-center lg:text-left">
            <p className="text-2xl font-bold">{t('home.ctaBottom')}</p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center lg:justify-start">
              <Link to="/advisor" className="rounded-xl bg-sun-400 px-6 py-4 font-bold text-forest-950">{t('home.ctaCrop')}</Link>
              <Link to="/doctor" className="rounded-xl border-2 border-white/70 px-6 py-4 font-bold">{t('home.ctaDoctor')}</Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
