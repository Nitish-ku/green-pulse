import { Component, Suspense, useEffect, type ReactNode } from 'react';
import { BrowserRouter, Link, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { I18nProvider, useI18n } from './i18n';
import { StoreProvider, useStore } from './state/store';
import { Footer, Navbar, Page } from './components/Layout';
import { Notice, Spinner } from './components/ui';
import { DiagnosisView } from './components/DiagnosisView';
import Home from './pages/Home';
import Advisor from './pages/Advisor';
import Doctor from './pages/Doctor';
import Guide from './pages/Guide';
import Dashboard from './pages/Dashboard';
import About from './pages/About';
import Plan from './pages/Plan';

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

function DiagnosisPage() {
  const { id } = useParams();
  const { t } = useI18n();
  const dx = useStore().diagnoses.find((d) => d.id === id);
  return (
    <Page narrow>
      {dx ? <DiagnosisView dx={dx} /> : <Notice tone="warn" title={t('results.notFound')} action={<Link to="/doctor" className="font-semibold underline">{t('nav.doctor')}</Link>} />}
    </Page>
  );
}

function NotFound() {
  const { t } = useI18n();
  return (
    <Page narrow>
      <h1 className="text-3xl font-bold text-forest-900">{t('errors.notFound')}</h1>
      <Link to="/" className="mt-4 inline-flex rounded-xl bg-forest-800 px-5 py-3 font-semibold text-white">{t('errors.goHome')}</Link>
    </Page>
  );
}

class ErrorBoundary extends Component<{ children: ReactNode; message: string; resetLabel: string }, { error: boolean }> {
  state = { error: false };
  static getDerivedStateFromError() { return { error: true }; }
  componentDidCatch(e: unknown) { console.error(e); }
  render() {
    if (this.state.error) {
      return (
        <Page narrow>
          <Notice tone="error" title={this.props.message} action={<a href="/" className="font-semibold underline">GREEN PULSE</a>} />
          <button type="button" className="mt-4 rounded-xl border border-beige-300 bg-white px-4 py-2 font-semibold text-forest-800"
            onClick={() => {
              try { for (const k of Object.keys(localStorage)) if (k.startsWith('gp.') && k !== 'gp.lang') localStorage.removeItem(k); } catch { /* ignore */ }
              window.location.href = '/';
            }}>{this.props.resetLabel}</button>
        </Page>
      );
    }
    return this.props.children;
  }
}

function Shell() {
  const { t } = useI18n();
  const { pathname } = useLocation();
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <div className="flex-1">
        <ErrorBoundary key={pathname} message={t('errors.boundary')} resetLabel={t('common.clearAll')}>
          <Suspense fallback={<Page><Spinner label={t('common.loading')} /></Page>}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/advisor" element={<Advisor />} />
              <Route path="/plan/:id" element={<Plan />} />
              <Route path="/doctor" element={<Doctor />} />
              <Route path="/diagnosis/:id" element={<DiagnosisPage />} />
              <Route path="/guide" element={<Guide />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/about" element={<About />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </div>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <I18nProvider>
      <StoreProvider>
        <BrowserRouter>
          <ScrollTop />
          <Shell />
        </BrowserRouter>
      </StoreProvider>
    </I18nProvider>
  );
}
