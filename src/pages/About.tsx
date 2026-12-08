import { Database, Info, Phone, ShieldCheck, Workflow } from 'lucide-react';
import { useI18n } from '../i18n';
import { Page } from '../components/Layout';

export default function About() {
  const { t } = useI18n();
  return (
    <Page narrow>
      <h1 className="text-3xl sm:text-4xl font-extrabold text-forest-900">{t('about.title')}</h1>
      <p className="mt-4 text-lg">{t('about.mission')}</p>
      <section className="card p-6 mt-8 space-y-3">
        <h2 className="flex items-center gap-2 text-2xl font-bold text-forest-900"><Workflow className="h-6 w-6" />{t('about.howTitle')}</h2>
        <ol className="list-decimal pl-6 space-y-2">{[1, 2, 3, 4].map((n) => <li key={n}>{t(`about.how${n}`)}</li>)}</ol>
      </section>
      <section className="card p-6 mt-5 space-y-3">
        <h2 className="flex items-center gap-2 text-2xl font-bold text-forest-900"><Database className="h-6 w-6" />{t('about.sourcesTitle')}</h2>
        <ul className="list-disc pl-6 space-y-1">{[1, 2, 3, 4].map((n) => <li key={n}>{t(`about.s${n}`)}</li>)}</ul>
      </section>
      <section className="card p-6 mt-5 space-y-3 bg-amber-50 border-amber-200">
        <h2 className="flex items-center gap-2 text-2xl font-bold text-amber-900"><Info className="h-6 w-6" />{t('about.disclaimerTitle')}</h2>
        <p>{t('about.disclaimer')}</p>
        <p className="flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-leaf-600" />{t('about.privacy')}</p>
        <a href="tel:18001801551" className="flex items-center gap-2 font-bold text-forest-800"><Phone className="h-5 w-5" />{t('about.contact')}</a>
      </section>
    </Page>
  );
}
