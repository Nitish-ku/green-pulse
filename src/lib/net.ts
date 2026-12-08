export class NetError extends Error {
  kind: 'timeout' | 'network' | 'http' | 'parse';
  status?: number;
  constructor(kind: NetError['kind'], message: string, status?: number) {
    super(message);
    this.kind = kind;
    this.status = status;
  }
}

/** fetch JSON with timeout and retry (exponential backoff). Never resolves with fake data. */
export async function fetchJson<T>(
  url: string,
  opts: { timeoutMs?: number; retries?: number; init?: RequestInit } = {},
): Promise<T> {
  const { timeoutMs = 12000, retries = 2, init } = opts;
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, { ...init, signal: ctrl.signal });
      if (!res.ok) {
        // 4xx (except 429) will not get better by retrying
        if (res.status < 500 && res.status !== 429) throw new NetError('http', `HTTP ${res.status}`, res.status);
        throw new NetError('http', `HTTP ${res.status}`, res.status);
      }
      const text = await res.text();
      clearTimeout(timer);
      try {
        return JSON.parse(text) as T;
      } catch {
        throw new NetError('parse', 'Invalid JSON');
      }
    } catch (e) {
      clearTimeout(timer);
      if (e instanceof DOMException && e.name === 'AbortError') lastErr = new NetError('timeout', 'Request timed out');
      else if (e instanceof NetError) {
        lastErr = e;
        if (e.kind === 'parse' || (e.kind === 'http' && e.status && e.status < 500 && e.status !== 429)) break;
      } else lastErr = new NetError('network', (e as Error)?.message || 'Network error');
      if (attempt < retries) await new Promise((r) => setTimeout(r, 600 * 2 ** attempt));
    }
  }
  throw lastErr;
}

export function errorKey(e: unknown): string {
  if (e instanceof NetError) {
    if (e.kind === 'timeout') return 'errors.timeout';
    if (e.kind === 'network') return navigator.onLine ? 'errors.network' : 'errors.offline';
    if (e.kind === 'parse') return 'errors.invalidResponse';
    return 'errors.server';
  }
  return 'errors.unknown';
}
