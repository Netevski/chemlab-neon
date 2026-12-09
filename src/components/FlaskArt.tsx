interface FlaskArtProps {
  accent: string
}

/** Декоративная неоновая колба-реактор. */
export function FlaskArt({ accent }: FlaskArtProps) {
  return (
    <svg className="flask-art" viewBox="0 0 240 236" aria-hidden="true">
      <defs>
        <linearGradient id="lab-liquid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={accent} stopOpacity="0.95" />
          <stop offset="100%" stopColor={accent} stopOpacity="0.12" />
        </linearGradient>
        <radialGradient id="lab-halo">
          <stop offset="0%" stopColor={accent} stopOpacity="0.3" />
          <stop offset="70%" stopColor={accent} stopOpacity="0.08" />
          <stop offset="100%" stopColor={accent} stopOpacity="0" />
        </radialGradient>
        <clipPath id="lab-clip">
          <path d="M78 62H162V172A24 24 0 0 1 138 196H102A24 24 0 0 1 78 172Z" />
        </clipPath>
      </defs>

      <circle cx="120" cy="132" r="112" fill="url(#lab-halo)" />
      <circle className="flask-art__pulse" cx="120" cy="132" r="96" fill="none" stroke={accent} strokeOpacity="0.12" />

      <path
        d="M78 62H162V172A24 24 0 0 1 138 196H102A24 24 0 0 1 78 172Z"
        fill="rgba(9, 15, 27, 0.82)"
        stroke={accent}
        strokeWidth="2"
        strokeLinejoin="round"
      />

      <g clipPath="url(#lab-clip)">
        <rect x="70" y="132" width="100" height="74" fill="url(#lab-liquid)" />
        <path
          className="flask-art__wave"
          d="M62 132q14-8 28 0t28 0 28 0 28 0 28 0v84H62Z"
          fill={accent}
          opacity="0.32"
        />
        <circle className="flask-art__bubble b1" cx="101" cy="176" r="3.4" fill={accent} />
        <circle className="flask-art__bubble b2" cx="122" cy="184" r="2.4" fill={accent} />
        <circle className="flask-art__bubble b3" cx="139" cy="172" r="4.2" fill={accent} />
        <circle className="flask-art__bubble b4" cx="111" cy="180" r="2" fill={accent} />
      </g>

      <path d="M78 62H162" stroke={accent} strokeWidth="1.6" opacity="0.55" />
      <ellipse cx="120" cy="62" rx="42" ry="7" fill="none" stroke={accent} strokeWidth="2" />
      <ellipse cx="120" cy="62" rx="42" ry="7" fill={accent} opacity="0.06" />

      <path d="M146 102h14M146 118h14M146 134h14" stroke={accent} strokeWidth="1.6" opacity="0.35" strokeLinecap="round" />
      <circle cx="120" cy="62" r="3" fill={accent} opacity="0.7" />

      <g className="flask-art__motes" fill={accent}>
        <circle cx="52" cy="92" r="1.6" opacity="0.5" />
        <circle cx="190" cy="112" r="2" opacity="0.4" />
        <circle cx="62" cy="158" r="1.2" opacity="0.35" />
        <circle cx="184" cy="168" r="1.4" opacity="0.45" />
      </g>
    </svg>
  )
}
