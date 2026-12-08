import type { ClimateData, GeoPlace, WeatherData } from '../types';
import { fetchJson } from './net';
import { STATES, stateByCode } from '../data/states';

interface GeoResult {
  name: string;
  latitude: number;
  longitude: number;
  country_code?: string;
  admin1?: string;
  admin2?: string;
  admin3?: string;
  postcodes?: string[];
}

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z]/g, '');

/**
 * Geocode the farmer's own location using Open-Meteo (free, no key).
 * Tries village, taluk, district and PIN in that order and only accepts results in India
 * whose state matches the selected state. Returns null if nothing matches: we never guess.
 */
export async function geocode(loc: { state: string; district: string; taluk: string; village: string; pin: string }): Promise<GeoPlace | null> {
  const st = stateByCode(loc.state);
  const stateName = st ? norm(st.name) : '';
  const attempts: { q: string; on: GeoPlace['matchedOn'] }[] = [];
  if (loc.village.trim()) attempts.push({ q: loc.village.trim(), on: 'village' });
  if (loc.taluk.trim()) attempts.push({ q: loc.taluk.trim(), on: 'taluk' });
  if (loc.district.trim()) attempts.push({ q: loc.district.trim(), on: 'district' });
  if (/^\d{6}$/.test(loc.pin.trim())) attempts.push({ q: loc.pin.trim(), on: 'pin' });

  for (const a of attempts) {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(a.q)}&count=20&language=en&format=json&countryCode=IN`;
    const data = await fetchJson<{ results?: GeoResult[] }>(url, { retries: 1 });
    const results = (data.results || []).filter((r) => (r.country_code || 'IN') === 'IN');
    const match =
      results.find((r) => stateName && r.admin1 && norm(r.admin1) === stateName && (a.on === 'district' || !loc.district || (r.admin2 && norm(r.admin2).includes(norm(loc.district).slice(0, 5))))) ||
      ((a.on === 'district' || a.on === 'pin' || !loc.district.trim()) ? results.find((r) => stateName && r.admin1 && norm(r.admin1) === stateName) : undefined);
    if (match) {
      return { name: match.name, admin1: match.admin1, admin2: match.admin2, lat: match.latitude, lon: match.longitude, matchedOn: a.on };
    }
  }
  return null;
}

export async function fetchWeather(place: GeoPlace): Promise<WeatherData> {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${place.lat}&longitude=${place.lon}` +
    `&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,weather_code` +
    `&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,weather_code` +
    `&hourly=soil_moisture_3_to_9cm&forecast_days=7&timezone=Asia%2FKolkata`;
  type R = {
    current: { temperature_2m: number; relative_humidity_2m: number; precipitation: number; wind_speed_10m: number; weather_code: number };
    daily: {
      time: string[]; temperature_2m_max: number[]; temperature_2m_min: number[]; precipitation_sum: number[];
      precipitation_probability_max: (number | null)[]; wind_speed_10m_max: number[]; weather_code: number[];
    };
    hourly?: { time: string[]; soil_moisture_3_to_9cm: (number | null)[] };
  };
  const d = await fetchJson<R>(url);
  if (!d?.current || !d?.daily?.time) throw new Error('Incomplete weather data');
  let soil: number | null = null;
  if (d.hourly?.soil_moisture_3_to_9cm?.length) {
    // hourly times are in IST (Asia/Kolkata); compare against IST, not UTC
    const nowIso = new Date(Date.now() + 5.5 * 3600000).toISOString().slice(0, 13);
    const idx = d.hourly.time.findIndex((t) => t.slice(0, 13) >= nowIso);
    const v = d.hourly.soil_moisture_3_to_9cm[idx >= 0 ? idx : 0];
    soil = typeof v === 'number' ? v : null;
  }
  return {
    place,
    now: {
      temp: d.current.temperature_2m,
      humidity: d.current.relative_humidity_2m,
      precipitation: d.current.precipitation,
      wind: d.current.wind_speed_10m,
      code: d.current.weather_code,
    },
    days: d.daily.time.map((date, i) => ({
      date,
      tMax: d.daily.temperature_2m_max[i],
      tMin: d.daily.temperature_2m_min[i],
      rain: d.daily.precipitation_sum[i] ?? 0,
      rainProb: d.daily.precipitation_probability_max[i] ?? 0,
      wind: d.daily.wind_speed_10m_max[i],
      code: d.daily.weather_code[i],
    })),
    soilMoisture: soil,
    fetchedAt: new Date().toISOString(),
  };
}

/** Last full calendar year of daily data, aggregated to monthly temperature and rainfall. */
export async function fetchClimate(place: GeoPlace): Promise<ClimateData> {
  const year = new Date().getFullYear() - 1;
  const url =
    `https://archive-api.open-meteo.com/v1/archive?latitude=${place.lat}&longitude=${place.lon}` +
    `&start_date=${year}-01-01&end_date=${year}-12-31&daily=temperature_2m_mean,precipitation_sum&timezone=Asia%2FKolkata`;
  const d = await fetchJson<{ daily: { time: string[]; temperature_2m_mean: (number | null)[]; precipitation_sum: (number | null)[] } }>(url, { timeoutMs: 20000 });
  const tSum = Array(12).fill(0), tN = Array(12).fill(0), rain = Array(12).fill(0);
  d.daily.time.forEach((t, i) => {
    const m = Number(t.slice(5, 7)) - 1;
    const tv = d.daily.temperature_2m_mean[i];
    const rv = d.daily.precipitation_sum[i];
    if (typeof tv === 'number') { tSum[m] += tv; tN[m]++; }
    if (typeof rv === 'number') rain[m] += rv;
  });
  if (tN.some((n) => n === 0)) throw new Error('Incomplete climate data');
  const monthlyTemp = tSum.map((s, i) => Math.round((s / tN[i]) * 10) / 10);
  const monthlyRain = rain.map((r) => Math.round(r));
  return { year, monthlyTemp, monthlyRain, annualRain: monthlyRain.reduce((a, b) => a + b, 0), source: 'open-meteo-archive' };
}

/** Coarse fallback from state averages. Always labelled as an estimate in the UI. */
export function stateBaselineClimate(stateCode: string): ClimateData | null {
  const st = STATES.find((s) => s.code === stateCode);
  if (!st) return null;
  const [kh, rb, zd, annual] = st.climate;
  const monthlyTemp = [rb, rb + 2, zd - 2, zd, zd + 1, kh + 1, kh, kh - 0.5, kh - 0.5, kh - 2, rb + 2, rb];
  const share = [0.01, 0.01, 0.015, 0.025, 0.05, 0.16, 0.25, 0.22, 0.15, 0.07, 0.03, 0.01];
  return {
    year: new Date().getFullYear() - 1,
    monthlyTemp,
    monthlyRain: share.map((s) => Math.round(s * annual)),
    annualRain: annual,
    source: 'state-baseline',
  };
}

/** WMO weather code -> i18n key under weather.codes.* */
export function weatherCodeKey(code: number): string {
  if (code === 0) return 'clear';
  if (code <= 2) return 'partlyCloudy';
  if (code === 3) return 'cloudy';
  if (code <= 48) return 'fog';
  if (code <= 57) return 'drizzle';
  if (code <= 67) return 'rain';
  if (code <= 77) return 'snow';
  if (code <= 82) return 'showers';
  return 'thunder';
}
