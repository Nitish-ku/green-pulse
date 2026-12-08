import { useEffect, useState } from 'react';
import { Sprout } from 'lucide-react';
import type { CropId } from '../types';
import { CROPS } from '../data/crops';
import { load, save } from '../lib/storage';

const memory = new Map<string, string | null>();
const inflight = new Map<string, Promise<string | null>>();

/** Real crop photograph from Wikipedia (no key needed). Falls back to an illustration if offline. */
function fetchThumb(title: string): Promise<string | null> {
  if (memory.has(title)) return Promise.resolve(memory.get(title)!);
  const cached = load<Record<string, string>>('gp.cropImgs', {});
  if (cached[title]) { memory.set(title, cached[title]); return Promise.resolve(cached[title]); }
  if (inflight.has(title)) return inflight.get(title)!;
  const p = fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`)
    .then((r) => (r.ok ? r.json() : null))
    .then((j) => {
      const src: string | null = j?.thumbnail?.source || j?.originalimage?.source || null;
      const url = src ? src.replace(/\/(\d+)px-/, '/640px-') : null;
      memory.set(title, url);
      if (url) save('gp.cropImgs', { ...load<Record<string, string>>('gp.cropImgs', {}), [title]: url });
      return url;
    })
    .catch(() => null)
    .finally(() => inflight.delete(title));
  inflight.set(title, p);
  return p;
}

export function CropImage({ cropId, alt, className = '' }: { cropId: CropId; alt: string; className?: string }) {
  const [src, setSrc] = useState<string | null>(memory.get(CROPS[cropId].wiki) ?? null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    fetchThumb(CROPS[cropId].wiki).then((u) => alive && setSrc(u));
    return () => { alive = false; };
  }, [cropId]);
  if (!src || failed) {
    return (
      <div className={`flex items-center justify-center bg-gradient-to-br from-leaf-100 to-beige-100 ${className}`} role="img" aria-label={alt}>
        <Sprout className="h-10 w-10 text-leaf-600" aria-hidden />
      </div>
    );
  }
  return <img src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} className={`object-cover ${className}`} />;
}
