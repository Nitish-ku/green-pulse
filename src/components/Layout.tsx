import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, Phone, X } from 'lucide-react';
import { useI18n } from '../i18n';
import type { Lang } from '../types';
import { LANGS } from '../types';

export function Logo({ light = false }: { light?: boolean }) {
  const { t } = useI18n();
  return (
    <Link to="/" className="flex items-center gap-2.5 shrink-0" aria-label={t('brand.name')}>
      <svg viewBox="0 0 64 64" className="h-10 w-10" aria-hidden>
        <rect width="64" height="64" rx="16" fill={light ? '#ffffff' : '#1a4d2e'} />
        <path d="M32 52c0-14 4-24 16-32-14 2-22 10-24 22" fill="none" stroke="#3fa34d" strokeWidth="5" strokeLinecap="round" />
        <path d="M10 36h10l4-8 6 16 5-12 3 4h16" fill="none" stroke="#f2b544" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className={`font-display text-xl font-extrabold tracking-wide ${light ? 'text-white' : 'text-forest-900'}`} style={{ fontFamily: "'Baloo 2', system-ui" }}>
        GREEN PULSE
      </span>
    </Link>
  );
}

export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { lang, setLang, t } = useI18n();
  return (
    <div className="flex items-center gap-1 rounded-xl bg-beige-100 p-1" role="group" aria-label={t('lang.label')}>
      {LANGS.map((l: Lang) => (
        <button
          key={l}
          lang={l}
          onClick={() => setLang(l)}
          aria-pressed={lang === l}
          className={`rounded-lg px-2.5 ${compact ? 'py-1.5' : 'py-2'} min-h-[40px] text-[0.95rem] font-semibold transition ${lang === l ? 'bg-forest-800 text-white shadow' : 'text-forest-800 hover:bg-white'}`}
          style={{ fontFamily: l === 'kn' ? "'Noto Sans Kannada'" : l === 'hi' ? "'Noto Sans Devanagari'" : undefined }}
        >
          {t(`lang.${l}`)}
        </button>
      ))}
    </div>
  );
}

const LINKS = [
  { to: '/', key: 'nav.home' },
  { to: '/advisor', key: 'nav.advisor' },
  { to: '/doctor', key: 'nav.doctor' },
  { to: '/guide', key: 'nav.guide' },
  { to: '/dashboard', key: 'nav.dashboard' },
  { to: '/about', key: 'nav.about' },
];

export function Navbar() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  useEffect(() => setOpen(false), [loc.pathname]);
  const linkCls = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-2 font-semibold transition whitespace-nowrap ${isActive ? 'bg-leaf-100 text-forest-900' : 'text-forest-800 hover:bg-leaf-50'}`;
  return (
    <nav className="sticky top-0 z-40 border-b border-beige-200 bg-beige-50/95 backdrop-blur">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 bg-white px-3 py-2 rounded">{t('nav.skip')}</a>
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
        <Logo />
        <div className="hidden xl:flex items-center gap-1">
          {LINKS.map((l) => <NavLink key={l.to} to={l.to} end={l.to === '/'} className={linkCls}>{t(l.key)}</NavLink>)}
        </div>
        <div className="flex items-center gap-2">
          <div className="hidden sm:block"><LanguageSwitcher compact /></div>
          <button className="xl:hidden rounded-lg p-2.5 text-forest-800 hover:bg-leaf-50" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={open ? t('nav.close') : t('nav.menu')}>
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>
      <div className="sm:hidden px-4 pb-3"><LanguageSwitcher compact /></div>
      {open && (
        <div className="xl:hidden border-t border-beige-200 bg-white px-4 py-3 fade-up">
          <div className="grid gap-1">
            {LINKS.map((l) => <NavLink key={l.to} to={l.to} end={l.to === '/'} className={linkCls}>{t(l.key)}</NavLink>)}
          </div>
        </div>
      )}
    </nav>
  );
}

export function Footer() {
  const { t } = useI18n();
  return (
    <footer className="mt-16 bg-forest-900 text-leaf-100">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 md:grid-cols-3">
        <div className="space-y-3">
          <Logo light />
          <p className="text-leaf-100/80">{t('brand.tagline')}</p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {LINKS.map((l) => <Link key={l.to} to={l.to} className="hover:text-white py-1">{t(l.key)}</Link>)}
        </div>
        <div className="space-y-2 text-sm text-leaf-100/80">
          <a href="tel:18001801551" className="flex items-center gap-2 text-base font-semibold text-sun-400"><Phone className="h-4 w-4" />{t('footer.kcc')}</a>
          <p>{t('footer.disclaimer')}</p>
          <p>{t('footer.rights')}</p>
        </div>
      </div>
    </footer>
  );
}

export function Page({ children, narrow = false }: { children: ReactNode; narrow?: boolean }) {
  return <main id="main" className={`mx-auto w-full ${narrow ? 'max-w-4xl' : 'max-w-7xl'} px-4 py-8 sm:py-10 fade-up`}>{children}</main>;
}
