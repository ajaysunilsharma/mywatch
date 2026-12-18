import { useState } from 'react';
import './WatchVisual.css';

/**
 * Displays a verified Wikimedia Commons / R2 watch photo with a tasteful CC
 * attribution link, or gracefully renders a bespoke dark-burgundy horological
 * SVG timepiece illustration tailored to the watch's style.
 */
function DialIllustration({ style = 'Everyday', brand = '' }) {
  const s = (style || '').toLowerCase();
  const isDigital = s.includes('digital');
  const isSquare = s.includes('integrated') || isDigital;
  const isDiver = s.includes('diver') || s.includes('gmt');
  const isChrono = s.includes('chrono');
  const isPilot = s.includes('pilot') || s.includes('field');

  return (
    <div className="watch-svg-fallback" aria-label={`${brand} illustration`}>
      <svg viewBox="0 0 220 260" className="watch-svg-art" role="img">
        <defs>
          <radialGradient id="dialGrad" cx="50%" cy="38%" r="65%">
            <stop offset="0%" stopColor="#63152C" />
            <stop offset="58%" stopColor="#260812" />
            <stop offset="100%" stopColor="#0E0408" />
          </radialGradient>
          <linearGradient id="goldGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F2DCB3" />
            <stop offset="50%" stopColor="#C8A165" />
            <stop offset="100%" stopColor="#8A6533" />
          </linearGradient>
          <linearGradient id="strapGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2E111B" />
            <stop offset="100%" stopColor="#12060A" />
          </linearGradient>
        </defs>

        <rect x="78" y="8" width="64" height="58" rx="6" fill="url(#strapGrad)" stroke="rgba(223,191,136,0.18)" />
        <rect x="78" y="194" width="64" height="58" rx="6" fill="url(#strapGrad)" stroke="rgba(223,191,136,0.18)" />

        <rect x="176" y="121" width="11" height="18" rx="3" fill="url(#goldGrad)" />
        {isChrono && (
          <>
            <rect x="172" y="92" width="10" height="10" rx="2" fill="url(#goldGrad)" transform="rotate(-18 177 97)" />
            <rect x="172" y="158" width="10" height="10" rx="2" fill="url(#goldGrad)" transform="rotate(18 177 163)" />
          </>
        )}

        {isDigital ? (
          <>
            <rect x="48" y="64" width="124" height="132" rx="28" fill="#1C1116" stroke="url(#goldGrad)" strokeWidth="2.5" />
            <rect x="64" y="88" width="92" height="62" rx="8" fill="#16211C" stroke="rgba(200,161,101,0.35)" strokeWidth="1.2" />
            <text x="110" y="128" textAnchor="middle" fill="#A9E5C5" fontFamily="JetBrains Mono, monospace" fontSize="22" fontWeight="600">
              10:10
            </text>
            <line x1="76" y1="168" x2="144" y2="168" stroke="rgba(223,191,136,0.28)" strokeWidth="1.5" />
          </>
        ) : isSquare ? (
          <>
            <polygon points="78,56 142,56 178,92 178,168 142,204 78,204 42,168 42,92" fill="url(#goldGrad)" opacity="0.88" />
            <polygon points="82,64 138,64 170,96 170,164 138,196 82,196 50,164 50,96" fill="url(#dialGrad)" />
          </>
        ) : (
          <>
            <circle cx="110" cy="130" r="70" fill="url(#goldGrad)" opacity="0.9" />
            {isDiver && (
              <circle cx="110" cy="130" r="65" fill="#17070D" stroke="rgba(240,217,176,0.35)" strokeWidth="1" strokeDasharray="3 5.5" />
            )}
            <circle cx="110" cy="130" r={isDiver ? 55 : 62} fill="url(#dialGrad)" stroke="rgba(240,217,176,0.2)" strokeWidth="1" />
          </>
        )}

        {!isDigital && (
          <>
            {[...Array(12)].map((_, i) => {
              const angle = (i * 30 * Math.PI) / 180;
              const rOuter = isDiver ? 49 : 54;
              const rInner = i % 3 === 0 ? rOuter - 9 : rOuter - 5;
              const x1 = 110 + Math.sin(angle) * rInner;
              const y1 = 130 - Math.cos(angle) * rInner;
              const x2 = 110 + Math.sin(angle) * rOuter;
              const y2 = 130 - Math.cos(angle) * rOuter;
              return (
                <line
                  key={i}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={i % 3 === 0 ? '#F2DCB3' : 'rgba(223,191,136,0.55)'}
                  strokeWidth={i % 3 === 0 ? 2.4 : 1.2}
                  strokeLinecap="round"
                />
              );
            })}

            {isPilot && <polygon points="110,79 104,90 116,90" fill="#F2DCB3" />}

            {isChrono && (
              <>
                <circle cx="88" cy="130" r="14" fill="rgba(0,0,0,0.28)" stroke="rgba(223,191,136,0.35)" strokeWidth="1" />
                <circle cx="132" cy="130" r="14" fill="rgba(0,0,0,0.28)" stroke="rgba(223,191,136,0.35)" strokeWidth="1" />
                <circle cx="110" cy="154" r="12" fill="rgba(0,0,0,0.28)" stroke="rgba(223,191,136,0.35)" strokeWidth="1" />
              </>
            )}

            <line x1="110" y1="130" x2="86" y2="112" stroke="#F7E5C4" strokeWidth="3.2" strokeLinecap="round" />
            <line x1="110" y1="130" x2="142" y2="105" stroke="#F7E5C4" strokeWidth="2.4" strokeLinecap="round" />
            <line x1="110" y1="136" x2="110" y2="85" stroke="#D95D7A" strokeWidth="1.2" strokeLinecap="round" />
            <circle cx="110" cy="130" r="3.5" fill="#F2DCB3" />
          </>
        )}
      </svg>
      <span className="watch-fallback-tag">Illustration · Photo wanted</span>
    </div>
  );
}

export default function WatchVisual({ watch, className = '', showAttribution = false }) {
  const [imgError, setImgError] = useState(false);
  const hasPhoto = watch?.thumbnailUrl && !imgError;

  return (
    <div className={`watch-visual ${className}`}>
      {hasPhoto ? (
        <img
          src={watch.thumbnailUrl}
          alt={`${watch.brand} ${watch.model}`}
          className="watch-visual-img"
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
        />
      ) : (
        <DialIllustration style={watch?.style} brand={watch?.brand} />
      )}

      {showAttribution && hasPhoto && watch?.imageSourceUrl && (
        <div className="watch-attribution">
          <span>Photo: </span>
          {watch.imageAuthorUrl ? (
            <a href={watch.imageAuthorUrl} target="_blank" rel="noopener noreferrer">
              {watch.imageAuthor || 'Contributor'}
            </a>
          ) : (
            <span>{watch.imageAuthor || 'Contributor'}</span>
          )}
          {' · '}
          <a href={watch.imageSourceUrl} target="_blank" rel="noopener noreferrer">
            {watch.imageLicense || 'Wikimedia Commons'}
          </a>
        </div>
      )}
    </div>
  );
}
