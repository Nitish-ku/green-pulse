// Shared helpers for the optional serverless routes. Files starting with "_" are not routes on Vercel.

export function json(body, status = 200, extra = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra },
  });
}

// Best-effort, per-instance rate limit. Enough to stop a single client from burning the key quota.
const hits = new Map();
export function rateLimited(request, limit, windowMs) {
  const ip = (request.headers.get('x-forwarded-for') || 'anon').split(',')[0].trim();
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < windowMs);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > limit;
}

export async function fetchWithTimeout(url, init = {}, ms = 15000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}
