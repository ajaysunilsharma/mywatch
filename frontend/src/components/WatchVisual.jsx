import { useState } from 'react';
import './WatchVisual.css';

/**
 * Displays a verified R2/Wikimedia watch photo with CC attribution, or a
 * refined Swiss porcelain & burgundy horological SVG illustration fallback.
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
          <radialGradient id="swissDial" cx="50%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#8E2242" />
            <stop offset="65%" stopColor="#561025" />
            <stop offset="100%" stopColor="#2F0814" />
          </radialGradient>
          <linearGradient id="swissGold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#E6CC9B" />
            <stop offset="50%" stopColor="#B89152" />
            <stop offset="100%" stopColor="#826230" />
          </linearGradient>
          <linearGradient id="swissStrap" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#59182B" />
            <stop offset="100%" stopColor="#2C0A14" />
          </linearGradient>
        </defs>

        <rect x="78" y="8" width="64" height="58" rx="6" fill="url(#swissStrap)" />
        <rect x="78" y="194" width="64" height="58" rx="6" fill="url(#swissStrap)" />
        <rect x="176" y="121" width="11" height="18" rx="3" fill="url(#swissGold)" />

        {isChrono && (
          <>
            <rect x="172" y="92" width="10" height="10" rx="2" fill="url(#swissGold)" transform="rotate(-18 177 97)" />
            <rect x="172" y="158" width="10" height="10" rx="2" fill="url(#swissGold)" transform="rotate(18 177 163)" />
          </>
        )}

        {isDigital ? (
          <>
            <rect x="48" y="64" width="124" height="132" rx="28" fill="#2A1D22" stroke="url(#swissGold)" strokeWidth="2.5" />
            <rect x="64" y="88" width="92" height="62" rx="8" fill="#DCE5DF" stroke="rgba(184,145,82,0.5)" strokeWidth="1.2" />
            <text x="110" y="128" textAnchor="middle" fill="#18221D" fontFamily="JetBrains Mono, monospace" fontSize="22" fontWeight="600">
              10:10
            </text>
            <line x1="76" y1="168" x2="144" y2="168" stroke="rgba(230,204,155,0.4)" strokeWidth="1.5" />
          </>
        ) : isSquare ? (
          <>
            <polygon points="78,56 142,56 178,92 178,168 142,204 78,204 42,168 42,92" fill="url(#swissGold)" />
            <polygon points="82,64 138,64 170,96 170,164 138,196 82,196 50,164 50,96" fill="url(#swissDial)" />
          </>
        ) : (
          <>
            <circle cx="110" cy="130" r="70" fill="url(#swissGold)" />
            {isDiver && (
              <circle cx="110" cy="130" r="64" fill="#3B0B19" stroke="rgba(246,232,204,0.45)" strokeWidth="1" strokeDasharray="3 5.5" />
            )}
            <circle cx="110" cy="130" r={isDiver ? 55 : 62} fill="url(#swissDial)" stroke="rgba(246,232,204,0.28)" strokeWidth="1" />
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
                  stroke={i % 3 === 0 ? '#FAF2E3' : 'rgba(250,242,227,0.6)'}
                  strokeWidth={i % 3 === 0 ? 2.4 : 1.2}
                  strokeLinecap="round"
                />
              );
            })}
            {isPilot && <polygon points="110,79 104,90 116,90" fill="#FAF2E3" />}
            {isChrono && (
              <>
                <circle cx="88" cy="130" r="14" fill="rgba(0,0,0,0.22)" stroke="rgba(250,242,227,0.4)" strokeWidth="1" />
                <circle cx="132" cy="130" r="14" fill="rgba(0,0,0,0.22)" stroke="rgba(250,242,227,0.4)" strokeWidth="1" />
                <circle cx="110" cy="154" r="12" fill="rgba(0,0,0,0.22)" stroke="rgba(250,242,227,0.4)" strokeWidth="1" />
              </>
            )}
            <line x1="110" y1="130" x2="86" y2="112" stroke="#FAF2E3" strokeWidth="3.2" strokeLinecap="round" />
            <line x1="110" y1="130" x2="142" y2="105" stroke="#FAF2E3" strokeWidth="2.4" strokeLinecap="round" />
            <line x1="110" y1="136" x2="110" y2="85" stroke="#E6CC9B" strokeWidth="1.2" strokeLinecap="round" />
            <circle cx="110" cy="130" r="3.5" fill="#E6CC9B" />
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

      {showAttribution && hasPhoto && (watch?.imageSourceUrl || watch?.imageLicense === 'Community Wristshot') && (
        <div className="watch-attribution">
          {watch.imageSourceUrl ? (
            <>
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
            </>
          ) : (
            <span>Wristshot by @{watch.imageAuthor || 'community'}</span>
          )}
        </div>
      )}
    </div>
  );
}
