/** Safe browser storage. Every access is guarded: private mode or blocked storage must never break the app. */
export function load<T>(key: string, fallback: T, session = false): T {
  try {
    const s = session ? window.sessionStorage : window.localStorage;
    const raw = s.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function save(key: string, value: unknown, session = false): boolean {
  try {
    const s = session ? window.sessionStorage : window.localStorage;
    s.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function remove(key: string) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}
