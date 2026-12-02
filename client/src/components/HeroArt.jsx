// Our own hero illustration (no stock images, no one else's artwork): a booking card,
// a sample tube, and two status chips.
export default function HeroArt() {
  return (
    <svg viewBox="0 0 480 420" className="h-auto w-full" role="img" aria-label="Illustration of a booking on a phone with a blood sample tube">
      <defs>
        <filter id="soft" x="-20%" y="-20%" width="140%" height="150%">
          <feDropShadow dx="0" dy="10" stdDeviation="12" floodColor="#0f766e" floodOpacity="0.18" />
        </filter>
        <linearGradient id="blob" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#99f6e4" />
          <stop offset="1" stopColor="#ccfbf1" />
        </linearGradient>
      </defs>

      <circle cx="245" cy="215" r="175" fill="url(#blob)" />
      <circle cx="400" cy="95" r="46" fill="#fde68a" opacity="0.7" />
      <circle cx="70" cy="330" r="30" fill="#fecdd3" opacity="0.8" />

      {/* phone / booking card */}
      <g filter="url(#soft)">
        <rect x="140" y="50" width="200" height="320" rx="30" fill="#ffffff" stroke="#e2e8f0" />
      </g>
      <rect x="215" y="62" width="50" height="6" rx="3" fill="#e2e8f0" />
      <rect x="160" y="88" width="160" height="34" rx="12" fill="#0f766e" />
      <rect x="172" y="100" width="70" height="10" rx="5" fill="#99f6e4" />

      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(160 ${140 + i * 62})`}>
          <rect width="160" height="52" rx="12" fill="#f8fafc" stroke="#e2e8f0" />
          <circle cx="26" cy="26" r="14" fill={['#ccfbf1', '#e0f2fe', '#fef3c7'][i]} />
          <rect x="50" y="14" width="76" height="9" rx="4.5" fill="#cbd5e1" />
          <rect x="50" y="30" width="48" height="8" rx="4" fill="#e2e8f0" />
          <circle cx="144" cy="26" r="7" fill={i === 0 ? '#0f766e' : '#e2e8f0'} />
          {i === 0 && <path d="M140.5 26.5l2.5 2.5 4-5" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />}
        </g>
      ))}
      <rect x="160" y="328" width="160" height="30" rx="15" fill="#0f766e" />
      <text x="240" y="348" textAnchor="middle" fontSize="12" fontWeight="700" fill="#ffffff" fontFamily="Segoe UI, system-ui, sans-serif">Book home visit</text>

      {/* sample tube */}
      <g transform="translate(372 262) rotate(22)">
        <path d="M-15 -62 V40 a15 15 0 0 0 30 0 V-62 z" fill="#ffffff" stroke="#0f766e" strokeWidth="3" />
        <path d="M-15 0 V40 a15 15 0 0 0 30 0 V0 z" fill="#fb7185" />
        <rect x="-20" y="-72" width="40" height="12" rx="5" fill="#0f766e" />
        <rect x="-6" y="-40" width="4" height="30" rx="2" fill="#e2e8f0" />
      </g>

      {/* status chips */}
      <g transform="translate(24 96)" filter="url(#soft)">
        <rect width="150" height="40" rx="20" fill="#ffffff" />
        <circle cx="22" cy="20" r="11" fill="#d1fae5" />
        <path d="M17 20.5l3.5 3.5 6-7" fill="none" stroke="#0f766e" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        <text x="42" y="25" fontSize="12.5" fontWeight="600" fill="#134e4a" fontFamily="Segoe UI, system-ui, sans-serif">Report ready</text>
      </g>
      <g transform="translate(20 312)" filter="url(#soft)">
        <rect width="168" height="40" rx="20" fill="#ffffff" />
        <circle cx="22" cy="20" r="11" fill="#fef3c7" />
        <path d="M22 14.5c-3 0-5 2.2-5 4.8 0 3.4 5 7.2 5 7.2s5-3.8 5-7.2c0-2.6-2-4.8-5-4.8z" fill="none" stroke="#b45309" strokeWidth="1.8" strokeLinejoin="round" />
        <text x="42" y="25" fontSize="12.5" fontWeight="600" fill="#78350f" fontFamily="Segoe UI, system-ui, sans-serif">Collector on the way</text>
      </g>
    </svg>
  )
}
