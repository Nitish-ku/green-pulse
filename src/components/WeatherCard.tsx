import { useCallback, useEffect, useRef, useState } from 'react';
import { CloudRain, CloudSun, Droplets, RefreshCw, Thermometer, Wind } from 'lucide-react';
import type { GeoPlace, WeatherData } from '../types';
import { fetchWeather, weatherCodeKey } from '../lib/weather';
import { errorKey } from '../lib/net';
import { useI18n } from '../i18n';
import { fmtDate, fmtNum } from '../lib/units';
import { ErrorBox, Spinner } from './ui';

export function weatherAlerts(w: WeatherData): { key: string; vars?: Record<string, number> }[] {
  const alerts: { key: string; vars?: Record<string, number> }[] = [];
  const rain7 = w.days.reduce((a, d) => a + d.rain, 0);
  const maxT = Math.max(...w.days.map((d) => d.tMax));
  const maxWind = Math.max(...w.days.map((d) => d.wind));
  if (w.now.humidity >= 80) alerts.push({ key: 'fungal' });
  if (rain7 >= 40) alerts.push({ key: 'heavyRain', vars: { mm: Math.round(rain7) } });
  if (maxT >= 38) alerts.push({ key: 'heat', vars: { t: Math.round(maxT) } });
  if (maxWind >= 30) alerts.push({ key: 'wind' });
  if (!alerts.length) alerts.push({ key: 'good' });
  return alerts;
}

export function useWeather(place: GeoPlace | null) {
  const [data, setData] = useState<WeatherData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const seq = useRef(0);
  const run = useCallback(() => {
    const my = ++seq.current;
    if (!place) { setData(null); setError(null); setLoading(false); return; }
    setLoading(true);
    setError(null);
    fetchWeather(place)
      .then((d) => { if (my === seq.current) setData(d); })
      .catch((e) => { if (my === seq.current) { setData(null); setError(errorKey(e)); } })
      .finally(() => { if (my === seq.current) setLoading(false); });
  }, [place]);
  useEffect(() => { run(); return () => { seq.current++; }; }, [run]);
  return { data, error, loading, refresh: run };
}

export function WeatherCard({ place }: { place: GeoPlace | null }) {
  const { t, lang } = useI18n();
  const { data, error, loading, refresh } = useWeather(place);
  if (!place) {
    return (
      <div className="card p-5">
        <h3 className="flex items-center gap-2 text-lg font-bold text-forest-900"><CloudSun className="h-5 w-5" />{t('weather.title')}</h3>
        <p className="mt-2 text-muted">{t('weather.noLocation')}</p>
      </div>
    );
  }
  return (
    <div className="card p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-lg font-bold text-forest-900">
          <CloudSun className="h-5 w-5" />{t('weather.title')}: {place.name}{place.admin2 ? `, ${place.admin2}` : ''}
        </h3>
        <button onClick={refresh} className="rounded-lg p-2 text-forest-800 hover:bg-leaf-50 no-print" aria-label={t('weather.refresh')} disabled={loading}>
          <RefreshCw className={`h-5 w-5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>
      {loading && !data && <Spinner label={t('common.loading')} />}
      {error && <ErrorBox message={`${t('weather.unavailable')} ${t(error)}`} onRetry={refresh} />}
      {data && (
        <>
          <div className="flex flex-wrap items-end gap-6">
            <div>
              <p className="text-sm text-muted">{t('weather.now')} · {t(`weather.codes.${weatherCodeKey(data.now.code)}`)}</p>
              <p className="text-4xl font-extrabold text-forest-900 flex items-center gap-1"><Thermometer className="h-7 w-7 text-sun-400" />{fmtNum(data.now.temp, lang, 1)}°C</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-4 text-sm">
              <span className="flex items-center gap-1.5"><Droplets className="h-4 w-4 text-sky-600" />{t('weather.humidity')}: <b>{data.now.humidity}%</b></span>
              <span className="flex items-center gap-1.5"><Wind className="h-4 w-4 text-muted" />{t('weather.wind')}: <b>{fmtNum(data.now.wind, lang)} km/h</b></span>
              <span className="flex items-center gap-1.5"><CloudRain className="h-4 w-4 text-sky-600" />{t('weather.rainChance')}: <b>{data.days[0]?.rainProb ?? 0}%</b></span>
            </div>
          </div>
          {data.soilMoisture !== null && (
            <p className="text-sm text-muted">{t('weather.soilMoisture')}: <b>{fmtNum(data.soilMoisture * 100, lang, 0)}%</b></p>
          )}
          <div>
            <p className="text-sm font-semibold text-forest-800 mb-2">{t('weather.forecast')}</p>
            <div className="-mx-1 overflow-x-auto px-1"><div className="grid min-w-[34rem] grid-cols-7 gap-1.5 text-center text-xs sm:text-sm">
              {data.days.map((d) => (
                <div key={d.date} className="rounded-lg bg-beige-50 border border-beige-200 px-1 py-2">
                  <p className="font-semibold text-forest-900">{fmtDate(d.date, lang, false)}</p>
                  <p className="mt-1">{Math.round(d.tMax)}°/{Math.round(d.tMin)}°</p>
                  <p className="text-sky-700 font-medium">{d.rain > 0 ? `${fmtNum(d.rain, lang, 0)}mm` : '-'}</p>
                  <p className="text-muted">{d.rainProb}%</p>
                </div>
              ))}
            </div></div>
          </div>
          <ul className="space-y-1.5">
            {weatherAlerts(data).map((a) => (
              <li key={a.key} className={`rounded-lg px-3 py-2 text-sm font-medium ${a.key === 'good' ? 'bg-leaf-50 text-forest-800' : 'bg-amber-50 text-amber-900'}`}>
                {t(`weather.alerts.${a.key}`, a.vars)}
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted">{t('weather.source', { time: new Date(data.fetchedAt).toLocaleTimeString(`${lang}-IN`, { hour: '2-digit', minute: '2-digit' }) })}</p>
        </>
      )}
    </div>
  );
}
