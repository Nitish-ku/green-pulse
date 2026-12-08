import { fetchWithTimeout, json, rateLimited } from './_lib.js';

// Optional live mandi prices from AGMARKNET via data.gov.in. Needs DATA_GOV_IN_API_KEY (free signup).
// Without the key the app shows reference prices (MSP or labelled estimates) instead.
const RESOURCE = '9ef84268-d588-465a-a308-a864a43d0070';
const SAFE = /^[\p{L}\p{N} ()/.,&'-]{1,80}$/u;

export async function GET(request) {
  const key = process.env.DATA_GOV_IN_API_KEY;
  if (!key) return json({ error: 'not_configured', records: [] }, 501);
  if (rateLimited(request, 30, 60_000)) return json({ error: 'rate_limited', records: [] }, 429);

  const params = new URL(request.url).searchParams;
  const commodity = params.get('commodity') || '';
  const state = params.get('state') || '';
  if (!SAFE.test(commodity) || !SAFE.test(state)) return json({ error: 'bad_request', records: [] }, 400);

  const url = new URL(`https://api.data.gov.in/resource/${RESOURCE}`);
  url.searchParams.set('api-key', key);
  url.searchParams.set('format', 'json');
  url.searchParams.set('limit', '50');
  url.searchParams.set('filters[commodity]', commodity);
  url.searchParams.set('filters[state]', state);

  try {
    const res = await fetchWithTimeout(url.toString(), {}, 12000);
    if (!res.ok) return json({ error: 'upstream', records: [] }, 502);
    const data = await res.json();
    const records = (Array.isArray(data?.records) ? data.records : [])
      .map((r) => ({
        market: String(r.market || ''),
        district: String(r.district || ''),
        min: Number(r.min_price) || 0,
        max: Number(r.max_price) || 0,
        modal: Number(r.modal_price) || 0,
        date: String(r.arrival_date || ''),
      }))
      .filter((r) => r.modal > 0)
      .slice(0, 20);
    return json({ records }, 200, { 'Cache-Control': 'public, s-maxage=3600' });
  } catch {
    return json({ error: 'upstream', records: [] }, 502);
  }
}
