/** Hand-drawn field illustration: sunrise over crop rows with a growing pulse line. */
export function HeroArt() {
  return (
    <svg viewBox="0 0 520 420" className="w-full h-auto" role="img" aria-hidden>
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fdf1d6" />
          <stop offset="1" stopColor="#f5efe2" />
        </linearGradient>
        <linearGradient id="field" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3fa34d" />
          <stop offset="1" stopColor="#1a4d2e" />
        </linearGradient>
        <clipPath id="frame"><rect x="10" y="10" width="500" height="400" rx="36" /></clipPath>
      </defs>
      <g clipPath="url(#frame)">
        <rect x="0" y="0" width="520" height="420" fill="url(#sky)" />
        <circle cx="380" cy="150" r="58" fill="#f2b544" opacity="0.9" />
        <circle cx="380" cy="150" r="84" fill="#f2b544" opacity="0.18" />
        <path d="M0 230 Q130 180 260 220 T520 200 V420 H0Z" fill="#6cc06b" opacity="0.55" />
        <path d="M0 260 Q150 220 300 255 T520 245 V420 H0Z" fill="url(#field)" />
        {Array.from({ length: 9 }).map((_, i) => (
          <path key={i} d={`M${260 + (i - 4) * 18} 270 Q ${260 + (i - 4) * 50} 340 ${260 + (i - 4) * 120} 430`} stroke="#123821" strokeWidth="3" fill="none" opacity="0.35" />
        ))}
        {Array.from({ length: 7 }).map((_, i) => {
          const x = 70 + i * 62;
          const y = 300 + (i % 2) * 14;
          return (
            <g key={i} transform={`translate(${x} ${y})`}>
              <path d="M0 40 V0" stroke="#22633b" strokeWidth="3" />
              <path d="M0 18 C -16 10 -20 -4 -18 -10 C -6 -6 0 4 0 18Z" fill="#6cc06b" />
              <path d="M0 10 C 16 2 20 -12 18 -18 C 6 -14 0 -4 0 10Z" fill="#3fa34d" />
            </g>
          );
        })}
        <path className="pulse-line" d="M40 120 H150 L170 90 L195 160 L220 70 L245 130 L260 115 H330" fill="none" stroke="#1a4d2e" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <rect x="10" y="10" width="500" height="400" rx="36" fill="none" stroke="#ebe1cb" strokeWidth="2" />
    </svg>
  );
}
